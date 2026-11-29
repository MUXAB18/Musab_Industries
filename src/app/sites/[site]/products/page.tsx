import { to } from "@/config/businesses";
import Link from "next/link";
import { loadSite, type SiteParams } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import LeatherPage from "@/components/sites/leather/Page";
import { ProductsPage } from "@/components/sites/leather/Inner";
import SurgicalPage from "@/components/sites/surgical/Page";
import * as Surgical from "@/components/sites/surgical/Inner";
import { PageHero, ProductGrid } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  return seoMeta(`/${(await loadSite(params)).slug}/products`);
}
export default async function Products({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  if (slug === "leather")
    return (
      <LeatherPage>
        <ProductsPage b={b} facts={facts} />
        <SeoExtras path={`/${slug}/products`} />
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <Surgical.ProductsPage b={b} facts={facts} />
        <SeoExtras path={`/${slug}/products`} />
      </SurgicalPage>
    );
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
      <SeoExtras path={`/${slug}/products`} />
    </>
  );
}
