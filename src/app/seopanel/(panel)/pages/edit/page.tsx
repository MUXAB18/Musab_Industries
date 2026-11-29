import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSeo } from "@/lib/seo/auth";
import { findPage } from "@/lib/seo/pages";
import { getEdits, getGlobal, getPageSeo } from "@/lib/seo/store";
import { effective } from "@/lib/seo/meta";
import { builtInSchema, fetchPage, pageImages } from "@/lib/seo/fetch";
import { emptyPage } from "@/lib/seo/types";
import PageEditor from "@/components/seopanel/PageEditor";
import { Title } from "@/components/admin/ui";
import { errText } from "@/lib/log";

export default async function EditPage({ searchParams }: { searchParams: Promise<{ path?: string }> }) {
  await requireSeo();
  const path = (await searchParams).path ?? "";
  const page = await findPage(path);
  if (!page) notFound();
  const [seo, g, edits] = await Promise.all([getPageSeo(path), getGlobal(), getEdits()]);
  let html = "", fetchError = "";
  try {
    const got = await fetchPage(path);
    if (got.status !== 200) fetchError = `The page answered with status ${got.status}, so its pictures cannot be listed.`;
    else html = got.html;
  } catch (e) { fetchError = errText(e); }
  const own = edits.filter((e) => e.tool === "images" && e.path === path);
  const images = pageImages(html);
  // A change stays listed even if the picture is no longer found on the page.
  for (const e of own) if (!images.some((i) => i.src === e.find)) images.push({ src: e.find, alt: "" });
  const pictures = images.map((i) => ({ src: i.src, alt: i.alt, to: own.find((e) => e.kind === "src" && e.find === i.src)?.to ?? "", newAlt: own.find((e) => e.kind === "alt" && e.find === i.src)?.to ?? i.alt }));
  const found = builtInSchema(html);
  const base = effective(page, emptyPage(), g);
  return (
    <>
      <Link href="/seopanel/pages" className="a-muted">← All pages</Link>
      <Title>{page.label}</Title>
      <p className="a-muted a-break">{page.section} · {page.path}</p>
      <PageEditor key={path} path={path} url={page.url} seo={seo} pictures={pictures} fetchError={fetchError} builtIn={page.builtIn.map((id) => ({ id, json: found[id] ?? "" }))}
        defaults={{ title: base.title, description: base.description, image: base.image, canonical: page.canonical || page.url, noindex: page.noindex, siteHidden: g.hideSite }} />
    </>
  );
}
