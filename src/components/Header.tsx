"use client";
import { to, hubHref, type Slug } from "@/config/businesses";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useContactEmail } from "@/components/Contact";

type Menu = { logo: string; mark: string; pill: string[][]; items: [string, string, string][]; quote: string };

// One menu bar for all three businesses: each has its own links and colours (see leather.css and surgical.css).
function menu(slug: Slug): Menu {
  const c = (path: string) => to(slug, path);
  const all: [string, string, string] = [hubHref(slug), "All Musab businesses", "Clothing, leather goods and surgical instruments"];
  if (slug === "leather") return {
    logo: "/logo-musab-mono.png", mark: "Musab Leather", quote: c("/quote"),
    pill: [["#top", "Home"], [c("/products"), "Products"], [c("/about"), "About"], [c("/contact"), "Contact"]],
    items: [
      [c("/#top"), "Home", "Back to the start"],
      [c("/products"), "Products", "Every jacket, wallet and belt we make"],
      [c("/products/category/jackets"), "Jackets", "Biker, bomber and classic leather jackets"],
      [c("/products/category/wallets"), "Wallets", "Bifold wallets, card holders and long wallets"],
      [c("/products/category/belts"), "Belts", "Dress, casual and reversible belts"],
      [c("/process"), "Process", "From your brief to shipped cartons"],
      [c("/about"), "About", "Who we are and how we work"],
      [c("/blog"), "Blog", "Buyer guides"],
      [c("/contact"), "Contact", "Email us or send a quote request"],
      all,
    ],
  };
  if (slug === "surgical") return {
    logo: "/logo-musab-ocean.png", mark: "Musab Surgical", quote: c("/quote"),
    pill: [["#top", "Home"], [c("/products"), "Products"], [c("/process"), "Process"], [c("/about"), "About"], [c("/contact"), "Contact"]],
    items: [
      [c("/#top"), "Home", "Back to the start"],
      [c("/products"), "Products", "Scissors, forceps, holders and retractors"],
      [c("/products/category/scissors"), "Scissors", "Operating, dissecting and bandage scissors"],
      [c("/products/category/forceps"), "Forceps and tweezers", "Dressing, tissue, haemostatic forceps and tweezers"],
      [c("/products/category/holders"), "Holders and retractors", "Needle holders, scalpel handles and retractors"],
      [c("/process"), "Process", "From your specification to shipped lots"],
      [c("/about"), "About", "Who we are and how we work"],
      [c("/blog"), "Blog", "Buyer guides"],
      [c("/contact"), "Contact", "Email us or send a quote request"],
      all,
    ],
  };
  return {
    logo: "/logo-musab-light.png", mark: "Musab Industries", quote: c("/#quote"),
    pill: [["#top", "Home"], [c("/products"), "Products"], [c("/fabrics"), "Fabrics"], ["#process", "Process"]],
    items: [
      [c("/#top"), "Home", "Back to the start"],
      [c("/products"), "Products", "Every garment we make, with colours and options"],
      [c("/#lines"), "Product lines", "Four product lines to choose from"],
      [c("/fabrics"), "Fabrics", "Compare weight, feel and decoration options"],
      [c("/process"), "Process", "From tech pack to shipped cartons"],
      [c("/about"), "About", "Who we are and how we work"],
      [c("/blog"), "Blog", "Guides on tech packs, fabrics and finishes"],
      [c("/#terms"), "Order terms", "Minimums and lead times"],
      [c("/contact"), "Contact", "Email us or send a quote request"],
      all,
    ],
  };
}

export default function Header({ slug = "clothing", contact }: { slug?: Slug; contact?: string }) {
  const fallback = useContactEmail();
  const email = contact ?? fallback;
  const { logo, mark, pill, items, quote } = menu(slug);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#top");
  const path = usePathname();
  // On its own domain a section's home is "/", otherwise "/<slug>".
  const home = path === `/${slug}` || path === "/";
  useEffect(() => {
    const f = () => {
      setScrolled(window.scrollY > 24);
      let cur = "#top";
      for (const [h] of menu(slug).pill) {
        const el = h === "#top" || h[0] !== "#" ? null : document.querySelector<HTMLElement>(h);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) cur = h;
      }
      setActive(home ? cur : menu(slug).pill.some(([h]) => h === path) ? path : "");
    };
    f(); window.addEventListener("scroll", f, { passive: true });
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("scroll", f); window.removeEventListener("keydown", k); };
  }, [home, path, slug]);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className={`header ${slug === "clothing" ? "dark" : slug === "leather" ? "lx-bar" : "sx-bar"} ${scrolled ? "scrolled" : ""}`}>
      <div className="wrap header-in">
        <a href={hubHref(slug)} className="brand" aria-label="Musab Industries, all businesses">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-logo" src={logo} alt={mark} width={95} height={55} />
        </a>

        <div className="pill-wrap">
        <nav className="pill-nav" aria-label="Main">
          <button className="dots" aria-expanded={open} aria-controls="menu-panel" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor">
              {open ? <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" /> : <><circle cx="5" cy="5" r="2" /><circle cx="13" cy="5" r="2" /><circle cx="5" cy="13" r="2" /><circle cx="13" cy="13" r="2" /></>}
            </svg>
          </button>
          <div className="pill-links">
            {pill.map(([h, t], i) => (
              <a key={h} href={h[0] === "#" ? to(slug, `/${h}`) : h} className={active === h ? "is-active" : ""} aria-current={active === h ? "location" : undefined} style={{ "--i": i } as React.CSSProperties}>{t}</a>
            ))}
          </div>
          <a className="pill-round" href={`mailto:${email}`} aria-label={`Email ${mark}`}>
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
              <a href={`mailto:${email}`} className="mp-mail">{email}</a>
              <a href={quote} className="mp-cta" onClick={() => setOpen(false)}>Request a quote</a>
            </div>
          </div>

        </div>

        <a href={quote} className="nav-cta">Request a quote
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      </div>
    </header>
  );
}
