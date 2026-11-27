import Link from "next/link";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import { businesses, GROUP_NAME, GROUP_TAGLINE, type Slug, to, hubHref } from "@/config/businesses";
import type { Facts } from "@/lib/settings";

const NAV = [["/products", "Products"], ["/process", "Process"], ["/about", "About"], ["/blog", "Blog"], ["/contact", "Contact"]];

export default function Chrome({ slug, facts, children }: { slug: Slug; facts: Facts; children: React.ReactNode }) {
  if (slug === "clothing") return <div className="theme-clothing"><Header /><main id="main">{children}</main><SiteFooter /></div>;
  const b = businesses[slug], wa = facts.whatsapp.replace(/\D/g, "");
  return (
    <div className={`theme-${slug} s-root`}>
      {slug === "leather" ? <Header slug="leather" contact={facts.email} /> : (
        <header className="s-head dark">
          <div className="wrap s-head-in">
            <div className="s-brand">
              <a href={hubHref(slug)} aria-label={`${GROUP_NAME}, all businesses`}>{/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-musab-light.png" alt={GROUP_NAME} width={83} height={48} />
              </a>
              <Link href={to(slug)}>{b.trade}</Link>
            </div>
            <nav aria-label="Main" className="s-nav">{NAV.map(([h, t]) => <Link key={h} href={to(slug, h)}>{t}</Link>)}</nav>
            <Link href={to(slug, "/quote")} className="btn btn-primary s-cta">Request a quote</Link>
            <details className="s-menu">
              <summary aria-label="Menu"><span /><span /><span /></summary>
              <nav aria-label="Mobile">{[...NAV, ["/quote", "Request a quote"]].map(([h, t]) => <a key={h} href={to(slug, h)}>{t}</a>)}<a href={hubHref(slug)}>All Musab businesses</a></nav>
            </details>
          </div>
        </header>
      )}
      <main id="main">{children}</main>
      <footer className="s-foot dark">
        <div className="wrap s-foot-grid">
          <div><strong>{GROUP_NAME}</strong><p>{GROUP_TAGLINE}</p></div>
          <div><h2>Products</h2><ul>{b.categories.map((c) => <li key={c.id}><Link href={to(slug, `/products/category/${c.id}`)}>{c.label}</Link></li>)}</ul></div>
          <div><h2>Company</h2><ul>{NAV.slice(1).map(([h, t]) => <li key={h}><Link href={to(slug, h)}>{t}</Link></li>)}<li><a href={hubHref(slug)}>All Musab businesses</a></li></ul></div>
          <div><h2>Get in touch</h2><ul>
            <li><a href={`mailto:${facts.email}`}>{facts.email}</a></li>
            {wa && <li><a href={`https://wa.me/${wa}`} rel="noopener">WhatsApp</a></li>}
            <li>{facts.hours}</li>
          </ul></div>
        </div>
        <p className="wrap s-copy">© {new Date().getFullYear()} {GROUP_NAME}</p>
      </footer>
    </div>
  );
}
