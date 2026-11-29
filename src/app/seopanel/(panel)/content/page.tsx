import { requireSeo } from "@/lib/seo/auth";
import { allPages, findPage } from "@/lib/seo/pages";
import { getContent, getEdits } from "@/lib/seo/store";
import { fetchPage, pageTexts, type TextItem } from "@/lib/seo/fetch";
import { businesses } from "@/config/businesses";
import { faqs, steps } from "@/config/site";
import { getFacts } from "@/lib/settings";
import ContentEditor, { type DataParts } from "@/components/seopanel/ContentEditor";
import PagePicker from "@/components/seopanel/PagePicker";
import { Title } from "@/components/admin/ui";
import { errText } from "@/lib/log";

/** The pages that have structured content, with what each holds now. */
async function dataParts(path: string): Promise<DataParts> {
  const saved = (await getContent())[path] ?? {};
  if (path === "/clothing") {
    const f = await getFacts("clothing");
    return { faqs: saved.faqs ?? faqs({ minOrder: f.moq, sampleDays: f.sampleDays, leadWeeks: f.leadWeeks }), steps: saved.steps ?? steps.map(({ title, text }) => ({ title, text })) };
  }
  const [, slug, rest] = path.split("/");
  if (slug !== "leather" && slug !== "surgical" && !(slug === "clothing" && rest === "process")) return {};
  const b = businesses[slug as "leather"];
  if (rest === "process" && path.split("/").length === 3) return { steps: saved.steps ?? b.process };
  return !rest && slug !== "clothing" ? { blurbs: b.categories.map((c) => ({ id: c.id, label: c.label, text: c.blurb })) } : {};
}

export default async function Content({ searchParams }: { searchParams: Promise<{ path?: string }> }) {
  await requireSeo();
  const asked = (await searchParams).path ?? "/";
  const path = (await findPage(asked)) ? asked : "/";
  const [pages, edits, content, parts] = await Promise.all([allPages(), getEdits(), getContent(), dataParts(path)]);
  let items: TextItem[] = [], error = "";
  try {
    const got = await fetchPage(path);
    if (got.status === 200) items = pageTexts(got.html); else error = `The page answered with status ${got.status}.`;
  } catch (e) { error = errText(e); }
  const mine = (e: (typeof edits)[number]) => e.path === path && (e.tool === "content" || e.tool === "images");
  return (
    <>
      <Title actions={<a href={path} target="_blank" rel="noreferrer" className="a-btn ghost">View page</a>}>Content Manager</Title>
      <div className="a-card a-filters"><PagePicker pages={pages.map(({ path, label, section }) => ({ path, label, section }))} path={path} base="/seopanel/content" /></div>
      <ContentEditor key={path} path={path} items={items} edits={edits.filter(mine)} other={edits.filter((e) => !mine(e))} parts={parts} saved={content[path] ?? {}} error={error} />
    </>
  );
}
