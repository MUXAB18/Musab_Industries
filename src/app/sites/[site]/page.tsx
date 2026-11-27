import type { Metadata } from "next";
import Link from "next/link";
import { loadSite, type SiteParams } from "@/lib/site-page";
import { ProductGrid, QuoteBlock, Steps } from "@/components/sites/Blocks";
import LeatherHero from "@/components/sites/LeatherHero";
import SurgicalHero from "@/components/sites/SurgicalHero";
import { to, siteUrl, SLUGS } from "@/config/businesses";

// Built ahead of time (and refreshed like the rest of the site), so the front page doors open without waiting.
export const generateStaticParams = () => SLUGS.filter((s) => s !== "clothing").map((site) => ({ site }));

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const { slug } = await loadSite(params);
  return { alternates: { canonical: siteUrl(slug) } };
}

export default async function SiteHome({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  const featured = b.categories.map((c) => b.products.find((p) => p.category === c.id)!);
  return (
    <>
      {slug === "leather" ? <LeatherHero facts={facts} /> : <SurgicalHero facts={facts} />}
      <section className="s-sec" aria-labelledby="cat-h">
        <div className="wrap">
          <h2 id="cat-h">What we make</h2>
          <ul className="s-cats">{b.categories.map((c) => <li key={c.id}><Link href={to(slug, `/products/category/${c.id}`)}><b>{c.label}</b><span>{c.blurb}</span><i>View range →</i></Link></li>)}</ul>
        </div>
      </section>
      <section className="s-sec alt" aria-labelledby="pop-h">
        <div className="wrap"><h2 id="pop-h">Products</h2><ProductGrid slug={slug} facts={facts} products={b.products.slice(0, 6)} /></div>
      </section>
      <section className="s-sec" aria-labelledby="how-h">
        <div className="wrap"><h2 id="how-h">How an order moves</h2><Steps b={b} /></div>
      </section>
      <QuoteBlock slug={slug} facts={facts} />
    </>
  );
}
