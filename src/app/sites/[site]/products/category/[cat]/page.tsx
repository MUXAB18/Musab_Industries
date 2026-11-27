import { notFound } from "next/navigation";
import { loadSite, meta } from "@/lib/site-page";
import { Crumbs, PageHero, ProductGrid, QuoteBlock } from "@/components/sites/Blocks";

type Props = { params: Promise<{ site: string; cat: string }> };
async function load(params: Props["params"]) {
  const s = await loadSite(params), { cat } = await params;
  const c = s.b.categories.find((x) => x.id === cat);
  if (!c) notFound();
  return { ...s, c };
}
export async function generateMetadata({ params }: Props) {
  const { b, c } = await load(params);
  return meta(`${c.label} manufacturer`, `${c.blurb} Private label and made to order by ${b.name} in Sialkot, Pakistan.`, `/products/category/${c.id}`);
}
export default async function CategoryPage({ params }: Props) {
  const { slug, b, c, facts } = await load(params);
  return (
    <>
      <PageHero eyebrow="Category" title={c.label} lede={c.blurb}>
        <Crumbs slug={slug} items={[["Home", "/"], ["Products", "/products"], [c.label, `/products/category/${c.id}`]]} />
      </PageHero>
      <section className="s-sec"><div className="wrap"><ProductGrid slug={slug} facts={facts} products={b.products.filter((p) => p.category === c.id)} /></div></section>
      <QuoteBlock slug={slug} facts={facts} category={c.label} heading={`Get a quote for ${c.label.toLowerCase()}.`} />
    </>
  );
}
