import Link from "next/link";
import { notFound } from "next/navigation";
import { siteUrl, to, originUrl } from "@/config/businesses";
import { jsonLd, loadSite, meta, priceText, productMoq } from "@/lib/site-page";
import { productCopy, toBlocks } from "@/lib/content";
import { Crumbs, ProductGrid, QuoteBlock } from "@/components/sites/Blocks";
import ProductArt from "@/components/sites/ProductArt";

type Props = { params: Promise<{ site: string; id: string }> };
async function load(params: Props["params"]) {
  const s = await loadSite(params), { id } = await params;
  const p = s.b.products.find((x) => x.id === id);
  if (!p) notFound();
  return { ...s, p, copy: await productCopy(s.slug, p.id) };
}
export async function generateMetadata({ params }: Props) {
  const { b, p, copy } = await load(params);
  return meta(copy?.title || `${p.name} manufacturer`, copy?.excerpt || `${p.name} made to order by ${b.name} in Sialkot, Pakistan. ${p.tagline}`, `/products/${p.id}`);
}
export default async function ProductPage({ params }: Props) {
  const { slug, b, p, facts, copy } = await load(params);
  const cat = b.categories.find((c) => c.id === p.category)!;
  const url = `${siteUrl(slug)}/products/${p.id}`;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: copy?.excerpt || p.tagline, url, category: cat.label, material: p.material,
    brand: { "@type": "Brand", name: b.name }, manufacturer: { "@type": "Organization", name: b.name },
    ...(p.image ? { image: `${originUrl(slug)}${p.image}` } : {}),
  };
  const more = b.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
  return (
    <>
      <section className="s-product">
        <div className="wrap">
          <Crumbs slug={slug} items={[["Home", "/"], ["Products", "/products"], [cat.label, `/products/category/${cat.id}`], [p.name, `/products/${p.id}`]]} />
          <div className="s-product-in">
            <ProductArt slug={slug} product={p} />
            <div>
              <h1>{p.name}</h1>
              <p className="lede">{p.tagline}</p>
              <dl className="s-spec">
                <div><dt>Material</dt><dd>{p.material}</dd></div>
                <div><dt>Minimum order</dt><dd>{productMoq(facts, p)} pieces</dd></div>
                <div><dt>Price range</dt><dd>{priceText(facts, p)}</dd></div>
                <div><dt>Options</dt><dd>{p.options}</dd></div>
                <div><dt>Finishing</dt><dd>{p.finishes.join(", ")}</dd></div>
                <div><dt>First sample</dt><dd>about {facts.sampleDays} days after approval of the brief</dd></div>
              </dl>
              <div className="s-actions"><a href="#quote" className="btn btn-primary">Request a quote</a><Link href={to(slug, "/process")} className="btn btn-ghost">How we work</Link></div>
            </div>
          </div>
          {copy && <div className="prose s-copytext">{toBlocks(copy.body).map((x, i) => <div key={i}>{x.h && <h2>{x.h}</h2>}<p>{x.p}</p></div>)}</div>}
        </div>
      </section>
      {more.length > 0 && <section className="s-sec alt"><div className="wrap"><h2>More {cat.label.toLowerCase()}</h2><ProductGrid slug={slug} facts={facts} products={more} /></div></section>}
      <QuoteBlock slug={slug} facts={facts} category={cat.label} details={`Product: ${p.name}. `} heading={`Get a quote for this ${p.name.toLowerCase()}.`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
    </>
  );
}
