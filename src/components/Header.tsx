"use client";
import { to, hubHref, type Slug } from "@/config/businesses";
import { useLayouts } from "@/components/seo/SiteLayouts";
import { defaultHeader } from "@/lib/seo/layout";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useContactEmail } from "@/components/Contact";

const MARKS: Record<Slug, string> = { clothing: "Musab Industries", leather: "Musab Leather", surgical: "Musab Surgical" };

export default function Header({ slug = "clothing", contact }: { slug?: Slug; contact?: string }) {
  const fallback = useContactEmail();
  const email = contact ?? fallback;
  // One menu bar for all three categories. The SEO panel's Site Layout screen can change its words and links.
  const layout = useLayouts()[slug]?.header ?? defaultHeader(slug);
  const { logo, bar: pill, menu: items, button } = layout, mark = MARKS[slug], quote = button.href;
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
      for (const { href: h } of pill) {
        const el = h === "#top" || h[0] !== "#" ? null : document.querySelector<HTMLElement>(h);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) cur = h;
      }
      setActive(home ? cur : pill.some((x) => x.href === path) ? path : "");
    };
    f(); window.addEventListener("scroll", f, { passive: true });
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("scroll", f); window.removeEventListener("keydown", k); };
  }, [home, path, pill]);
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
            {pill.map(({ href: h, label: t }, i) => (
              <a key={`${h}-${i}`} href={h[0] === "#" ? to(slug, `/${h}`) : h} className={active === h ? "is-active" : ""} aria-current={active === h ? "location" : undefined} style={{ "--i": i } as React.CSSProperties}>{t}</a>
            ))}
          </div>
          <a className="pill-round" href={`mailto:${email}`} aria-label={`Email ${mark}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
          </a>
        </nav>
          <div id="menu-panel" className={`menu-panel ${open ? "open" : ""}`} inert={!open}>
            <ul className="mp-grid">
              {items.map(({ href: h, label: t, note: d }, i) => (
                <li key={`${h}-${i}`}>
                  <a href={h} className="mp-item" style={{ "--i": i } as React.CSSProperties} onClick={() => setOpen(false)}>
                    <span><b>{t}</b><small>{d}</small></span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mp-foot">
              <a href={`mailto:${email}`} className="mp-mail">{email}</a>
              <a href={quote} className="mp-cta" onClick={() => setOpen(false)}>{button.label}</a>
            </div>
          </div>

        </div>

        <a href={quote} className="nav-cta">{button.label}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      </div>
    </header>
  );
}
