import { to, hubHref } from "@/config/businesses";
import Link from "next/link";
import { getFacts } from "@/lib/settings";
import { getLayouts } from "@/lib/seo/store";
import { defaultFooter } from "@/lib/seo/layout";
import FooterExtras from "@/components/seo/FooterExtras";

export default async function SiteFooter() {
  const facts = await getFacts("clothing");
  const wa = facts.whatsapp.replace(/\D/g, "");
  const f = (await getLayouts()).clothing?.footer ?? defaultFooter("clothing");
  const email = f.email || facts.email;
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="f-brand">{/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.logo} alt="Musab Industries" width={156} height={90} />
            <p>{f.tagline}</p>
          </div>
          {f.columns.map((c) => (
            <div key={c.title}>
              <h4>{c.title}</h4>
              <ul>{c.links.map((l, i) => <li key={i}><Link className="f-link" href={l.href}>{l.label}</Link></li>)}</ul>
            </div>
          ))}
          <div>
            <h4>Get in touch</h4>
            <p className="f-note">Send a tech pack or a sketch and we will reply with a quote and a sample plan.</p>
            <a className="f-pill" href={`mailto:${email}`}>
              <span className="f-at">@</span>
              <span className="f-mail">{email}</span>
              <span className="f-go" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
            </a>
            {wa && <p><a className="f-link" href={`https://wa.me/${wa}`} rel="noopener">Message us on WhatsApp</a></p>}
            <Link className="f-link f-quote" href={to("clothing", "/#quote")}>Request a quote <svg className="ar" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" /></svg></Link>
          </div>
        </div>
        <FooterExtras f={f} />
        <div className="footer-base">
          <p>{f.copyright.replace("{year}", String(new Date().getFullYear()))}</p>
          <p>{facts.hours}</p>
        </div>
      </div>
    </footer>
  );
}
