import Link from "next/link";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import { GROUP_NAME, type Slug } from "@/config/businesses";
import { getLayouts } from "@/lib/seo/store";
import { defaultFooter } from "@/lib/seo/layout";
import FooterExtras from "@/components/seo/FooterExtras";
import type { Facts } from "@/lib/settings";

export default async function Chrome({ slug, facts, children }: { slug: Slug; facts: Facts; children: React.ReactNode }) {
  if (slug === "clothing") return <div className="theme-clothing"><Header /><main id="main">{children}</main><SiteFooter /></div>;
  const wa = facts.whatsapp.replace(/\D/g, "");
  const f = (await getLayouts())[slug]?.footer ?? defaultFooter(slug), email = f.email || facts.email;
  return (
    <div className={`theme-${slug} s-root`}>
      <Header slug={slug} contact={email} />
      <main id="main">{children}</main>
      <footer className="s-foot dark">
        <div className="wrap s-foot-grid">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.logo && <img src={f.logo} alt={GROUP_NAME} width={120} height={70} />}
            <strong>{GROUP_NAME}</strong><p>{f.tagline}</p>
          </div>
          {f.columns.map((c) => <div key={c.title}><h2>{c.title}</h2><ul>{c.links.map((l, i) => <li key={i}><Link href={l.href}>{l.label}</Link></li>)}</ul></div>)}
          <div><h2>Get in touch</h2><ul>
            <li><a href={`mailto:${email}`}>{email}</a></li>
            {wa && <li><a href={`https://wa.me/${wa}`} rel="noopener">WhatsApp</a></li>}
            <li>{facts.hours}</li>
          </ul></div>
        </div>
        <div className="wrap"><FooterExtras f={f} /></div>
        <p className="wrap s-copy">{f.copyright.replace("{year}", String(new Date().getFullYear()))}</p>
      </footer>
    </div>
  );
}
