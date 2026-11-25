import Link from "next/link";
import { lines, site } from "@/config/site";

export default function SiteFooter() {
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
              <li><Link className="f-link" href="/products">All products</Link></li>
              <li><Link className="f-link" href="/#lines">Product lines</Link></li>
              <li><Link className="f-link" href="/fabrics">Fabrics</Link></li>
              <li><Link className="f-link" href="/#process">Production process</Link></li>
              <li><Link className="f-link" href="/#terms">Order terms</Link></li>
              <li><Link className="f-link" href="/about">About us</Link></li>
              <li><Link className="f-link" href="/blog">Guides</Link></li>
            </ul>
          </div>
          <div>
            <h4>Product lines</h4>
            <ul>{lines.map((l) => <li key={l.id}><Link className="f-link" href="/#lines">{l.title}</Link></li>)}</ul>
          </div>
          <div>
            <h4>Get in touch</h4>
            <p className="f-note">Send a tech pack or a sketch and we will reply with a quote and a sample plan.</p>
            <a className="f-pill" href={`mailto:${site.email}`}>
              <span className="f-at">@</span>
              <span className="f-mail">{site.email}</span>
              <span className="f-go" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
            </a>
            <Link className="f-link f-quote" href="/#quote">Request a quote <svg className="ar" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" /></svg></Link>
          </div>
        </div>
        <div className="footer-base">
          <p>© {new Date().getFullYear()} Musab Industries &nbsp;·&nbsp; All rights reserved</p>
          <p>{site.hours}</p>
        </div>
      </div>
    </footer>
  );
}
