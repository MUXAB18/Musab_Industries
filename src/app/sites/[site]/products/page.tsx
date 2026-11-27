import { to } from "@/config/businesses";
import Link from "next/link";
import { loadSite, meta, type SiteParams } from "@/lib/site-page";
import { PageHero, ProductGrid } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  const { b } = await loadSite(params);
  return meta("Products", `${b.products.map((p) => p.name).join(", ")}. Made to order in Sialkot, Pakistan.`, "/products");
}
export default async function Products({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  return (
    <>
      <PageHero eyebrow="Products" title={`${b.trade} made to order`} lede={`${b.products.length} products. Minimum ${facts.moq} pieces unless stated otherwise.`} />
      {b.categories.map((c) => (
        <section key={c.id} className="s-sec" aria-labelledby={`c-${c.id}`}>
          <div className="wrap">
            <h2 id={`c-${c.id}`}><Link href={to(slug, `/products/category/${c.id}`)}>{c.label}</Link></h2>
            <ProductGrid slug={slug} facts={facts} products={b.products.filter((p) => p.category === c.id)} />
          </div>
        </section>
      ))}
    </>
  );
}
