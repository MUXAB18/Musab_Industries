import { requireSeo } from "@/lib/seo/auth";
import { allPages, findPage } from "@/lib/seo/pages";
import { getEdits } from "@/lib/seo/store";
import LiveRules from "@/components/seopanel/LiveRules";
import PagePicker from "@/components/seopanel/PagePicker";
import { Title } from "@/components/admin/ui";

export default async function Screen({ searchParams }: { searchParams: Promise<{ path?: string }> }) {
  await requireSeo();
  const asked = (await searchParams).path ?? "/";
  const path = (await findPage(asked)) ? asked : "/";
  const [pages, edits] = await Promise.all([allPages(), getEdits()]);
  const hits = pages.map(({ path, label, section }) => ({ path, label, section }));
  return (
    <>
      <Title actions={<a href={path} target="_blank" rel="noreferrer" className="a-btn ghost">View page</a>}>Page Links</Title>
      <div className="a-card a-filters"><PagePicker pages={hits} path={path} base="/seopanel/links" /></div>
      <LiveRules key={path} mode="links" path={path} edits={edits} pages={hits} />
    </>
  );
}
