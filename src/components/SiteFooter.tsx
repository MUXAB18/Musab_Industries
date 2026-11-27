import { to, hubHref } from "@/config/businesses";
import Link from "next/link";
import { lines } from "@/config/site";
import { getFacts } from "@/lib/settings";

export default async function SiteFooter() {
  const facts = await getFacts("clothing");
  const wa = facts.whatsapp.replace(/\D/g, "");
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="f-brand">{/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-musab-dark.png" alt="Musab Industries" width={156} height={90} />
            <p>Custom clothing manufacturing for brands, teams and businesses.</p>
          </div>
          <div>
            <h4>Company</h4>
            <ul>
              <li><Link className="f-link" href={to("clothing", "/products")}>All products</Link></li>
              <li><Link className="f-link" href={to("clothing", "/#lines")}>Product lines</Link></li>
              <li><Link className="f-link" href={to("clothing", "/fabrics")}>Fabrics</Link></li>
              <li><Link className="f-link" href={to("clothing", "/process")}>Production process</Link></li>
              <li><Link className="f-link" href={to("clothing", "/#terms")}>Order terms</Link></li>
              <li><Link className="f-link" href={to("clothing", "/about")}>About us</Link></li>
              <li><Link className="f-link" href={to("clothing", "/blog")}>Guides</Link></li>
              <li><Link className="f-link" href={to("clothing", "/contact")}>Contact</Link></li>
              <li><a className="f-link" href={hubHref("clothing")}>All Musab businesses</a></li>
            </ul>
          </div>
          <div>
            <h4>Product lines</h4>
            <ul>{lines.map((l) => <li key={l.id}><Link className="f-link" href={to("clothing", "/#lines")}>{l.title}</Link></li>)}</ul>
          </div>
          <div>
            <h4>Get in touch</h4>
            <p className="f-note">Send a tech pack or a sketch and we will reply with a quote and a sample plan.</p>
            <a className="f-pill" href={`mailto:${facts.email}`}>
              <span className="f-at">@</span>
              <span className="f-mail">{facts.email}</span>
              <span className="f-go" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
            </a>
            {wa && <p><a className="f-link" href={`https://wa.me/${wa}`} rel="noopener">Message us on WhatsApp</a></p>}
            <Link className="f-link f-quote" href={to("clothing", "/#quote")}>Request a quote <svg className="ar" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" /></svg></Link>
          </div>
        </div>
        <div className="footer-base">
          <p>© {new Date().getFullYear()} Musab Industries &nbsp;·&nbsp; All rights reserved</p>
          <p>{facts.hours}</p>
        </div>
      </div>
    </footer>
  );
}
