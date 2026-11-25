"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";

const pillLinks = [["#top", "Home"], ["/products", "Products"], ["/fabrics", "Fabrics"], ["#process", "Process"]];
const items: [string, string, string][] = [
  ["/#top", "Home", "Back to the start"],
  ["/products", "Products", "Every garment we make, with colours and options"],
  ["/#lines", "Product lines", "Four product lines to choose from"],
  ["/fabrics", "Fabrics", "Compare weight, feel and decoration options"],
  ["/#process", "Process", "From tech pack to shipped cartons"],
  ["/about", "About", "Who we are and how we work"],
  ["/blog", "Blog", "Guides on tech packs, fabrics and finishes"],
  ["/#terms", "Order terms", "Minimums and lead times"],
  ["/#quote", "Contact", "Tell us what you need made"],
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#top");
  const path = usePathname();
  const home = path === "/";
  useEffect(() => {
    const f = () => {
      setScrolled(window.scrollY > 24);
      let cur = "#top";
      for (const [h] of pillLinks) {
        const el = h === "#top" || h[0] !== "#" ? null : document.querySelector<HTMLElement>(h);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) cur = h;
      }
      setActive(home ? cur : path === "/products" || path === "/fabrics" ? path : "");
    };
    f(); window.addEventListener("scroll", f, { passive: true });
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("scroll", f); window.removeEventListener("keydown", k); };
  }, [home, path]);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className={`header dark ${scrolled ? "scrolled" : ""}`}>
      <div className="wrap header-in">
        <a href="/#top" className="brand" aria-label="Musab Industries, home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-logo" src="/logo-musab-light.png" alt="Musab Industries" width={95} height={55} />
        </a>

        <div className="pill-wrap">
        <nav className="pill-nav" aria-label="Main">
          <button className="dots" aria-expanded={open} aria-controls="menu-panel" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor">
              {open ? <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" /> : <><circle cx="5" cy="5" r="2" /><circle cx="13" cy="5" r="2" /><circle cx="5" cy="13" r="2" /><circle cx="13" cy="13" r="2" /></>}
            </svg>
          </button>
          <div className="pill-links">
            {pillLinks.map(([h, t], i) => (
              <a key={h} href={h[0] === "#" ? `/${h}` : h} className={active === h ? "is-active" : ""} aria-current={active === h ? "location" : undefined} style={{ "--i": i } as React.CSSProperties}>{t}</a>
            ))}
          </div>
          <a className="pill-round" href={`mailto:${site.email}`} aria-label="Email Musab Industries">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
          </a>
        </nav>
          <div id="menu-panel" className={`menu-panel ${open ? "open" : ""}`} inert={!open}>
            <ul className="mp-grid">
              {items.map(([h, t, d], i) => (
                <li key={h}>
                  <a href={h} className="mp-item" style={{ "--i": i } as React.CSSProperties} onClick={() => setOpen(false)}>
                    <span><b>{t}</b><small>{d}</small></span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mp-foot">
              <a href={`mailto:${site.email}`} className="mp-mail">{site.email}</a>
              <a href="/#quote" className="mp-cta" onClick={() => setOpen(false)}>Request a quote</a>
            </div>
          </div>

        </div>

        <a href="/#quote" className="nav-cta">Request a quote
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      </div>
    </header>
  );
}
