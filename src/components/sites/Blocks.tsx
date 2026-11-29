import { to, siteUrl } from "@/config/businesses";
import Link from "next/link";
import type { Business, Slug } from "@/config/businesses";
import type { SiteProduct } from "@/lib/catalog";
import type { Facts } from "@/lib/settings";
import { productMoq } from "@/lib/site-page";
import { BuiltIn } from "@/components/seo/SeoExtras";
import QuoteForm from "@/components/QuoteForm";
import ProductArt from "./ProductArt";

export function PageHero({ eyebrow, title, lede, children }: { eyebrow: string; title: string; lede?: string; children?: React.ReactNode }) {
  return (
    <section className="page-hero dark s-hero">
      <div className="wrap">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}

export function ProductGrid({ slug, facts, products }: { slug: Slug; facts: Facts; products: SiteProduct[] }) {
  return (
    <ul className="s-grid">
      {products.map((p) => (
        <li key={p.id}>
          <Link href={to(slug, `/products/${p.id}`)} className="s-card">
            <ProductArt slug={slug} product={p} />
            <b>{p.name}</b><span>{p.tagline}</span><small>Minimum {productMoq(facts, p)} pieces</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Steps({ b }: { b: Business }) {
  return <ol className="s-steps">{b.process.map((s, i) => <li key={s.title}><i>{i + 1}</i><div><b>{s.title}</b><p>{s.text}</p></div></li>)}</ol>;
}

export function Crumbs({ items, slug, path }: { items: [string, string][]; slug: Slug; path: string }) {
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${siteUrl(slug)}${path === "/" ? "" : path}` })) };
  return (
    <nav className="s-crumbs" aria-label="Breadcrumb">
      {items.map(([name, to_], i) => (i < items.length - 1 ? <Link key={to_} href={to(slug, to_)}>{name}</Link> : <span key={to_} aria-current="page">{name}</span>))}
      <BuiltIn path={path} id="breadcrumbs" data={ld} />
    </nav>
  );
}

export function QuoteBlock({ slug, facts, category, details, heading = "Tell us what you need made." }: { slug: Slug; facts: Facts; category?: string; details?: string; heading?: string }) {
  return (
    <section id="quote" className="dark quote-sec s-quote" aria-labelledby="quote-h">
      <div className="wrap">
        <QuoteForm key={`${category ?? ""}|${details ?? ""}`} business={slug} email={facts.email} minOrder={facts.moq} sampleDays={facts.sampleDays} initialCategory={category} initialDetails={details}>
          <div className="quote-head">
            <p className="eyebrow">Request a quote</p>
            <h2 id="quote-h">{heading}</h2>
            <p className="lede">Four quick steps. A person reads every request and replies by email.</p>
          </div>
        </QuoteForm>
      </div>
    </section>
  );
}
