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
      <Header slug={slug} contact={facts.email} />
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
