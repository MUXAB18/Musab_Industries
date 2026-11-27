import type { Metadata } from "next";
import Link from "next/link";
import { loadSite, type SiteParams } from "@/lib/site-page";
import { ProductGrid, QuoteBlock, Steps } from "@/components/sites/Blocks";
import ProductArt from "@/components/sites/ProductArt";
import LeatherHero from "@/components/sites/LeatherHero";
import { GROUP_TAGLINE, to, siteUrl } from "@/config/businesses";

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const { slug } = await loadSite(params);
  return { alternates: { canonical: siteUrl(slug) } };
}

export default async function SiteHome({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  const featured = b.categories.map((c) => b.products.find((p) => p.category === c.id)!);
  return (
    <>
      {slug === "leather" ? <LeatherHero facts={facts} /> : (
      <section className="dark s-home" aria-labelledby="home-h">
        <div className="wrap s-home-in">
          <div>
            <p className="eyebrow">{GROUP_TAGLINE}</p>
            <h1 id="home-h">{b.headline}</h1>
            <p className="lede">{b.description}</p>
            <div className="s-actions">
              <Link href={to(slug, "/quote")} className="btn btn-primary">Request a quote</Link>
              <Link href={to(slug, "/products")} className="btn btn-ghost">See products</Link>
            </div>
            <dl className="s-facts">
              <div><dt>Minimum order</dt><dd>{facts.moq} pieces</dd></div>
              <div><dt>First sample</dt><dd>about {facts.sampleDays} days</dd></div>
              <div><dt>Bulk production</dt><dd>{facts.leadWeeks} weeks</dd></div>
            </dl>
          </div>
          <ul className="s-home-art">{featured.map((p) => <li key={p.id}><ProductArt slug={slug} product={p} /></li>)}</ul>
        </div>
      </section>
      )}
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
