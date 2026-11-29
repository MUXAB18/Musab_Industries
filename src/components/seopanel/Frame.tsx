"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "@/components/admin/icons";
import { seoLogout } from "@/app/seopanel/actions/auth";
import { SCREENS } from "./screens";
import Palette, { type PageHit } from "./Palette";

/** The same frame as the other panels: a floating top bar, a rounded side bar and the page. */
export default function Frame({ user, pages, children }: { user: { email: string; owner: boolean }; pages: PageHit[]; children: React.ReactNode }) {
  const path = usePathname();
  const [narrow, setNarrow] = useState(false);
  const [menu, setMenu] = useState(false);
  const [dark, setDark] = useState(false);
  const [search, setSearch] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.dataset.sp === "dark");
    try { setNarrow(localStorage.getItem("sp-narrow") === "1"); } catch { /* storage blocked */ }
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch((s) => !s); }
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); delete document.documentElement.dataset.sp; };
  }, []);
  useEffect(() => {
    setMenu(false); setSearch(false);
    document.querySelectorAll<HTMLElement>("[popover]:popover-open").forEach((m) => m.hidePopover());
    // The screen you are on is always in view in the side bar.
    document.querySelector('.sp-side [aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [path]);
  const remember = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
  const theme = () => { const next = dark ? "light" : "dark"; document.documentElement.dataset.sp = next; remember("sp-theme", next); setDark(!dark); };
  const collapse = () => { remember("sp-narrow", narrow ? "0" : "1"); setNarrow(!narrow); };
  const on = (href: string) => (href === "/seopanel" ? path === href : path === href || path.startsWith(`${href}/`));
  const initial = (user.email[0] ?? "?").toUpperCase();
  return (
    <div className="sp">
      <div className={`sp-shell ${narrow ? "narrow" : ""}`}>
        <header className="a-top">
          <div className="sp-start">
            <button type="button" className="a-icon ring sp-burger" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu}><Icon name="menu" /></button>
            <button type="button" className="a-icon ring sp-collapse" onClick={collapse} aria-label={narrow ? "Widen the side bar" : "Narrow the side bar"} title={narrow ? "Widen the side bar" : "Narrow the side bar"} aria-pressed={narrow}><Icon name="panel" /></button>
            <Link href="/seopanel" className="a-logo sp-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="on-light" src="/logo-musab-dark.png" alt="Musab Industries" width={83} height={48} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="on-dark" src="/logo-musab-light.png" alt="Musab Industries" width={83} height={48} />
              <span>SEO</span>
            </Link>
          </div>
          <button type="button" className="sp-find" onClick={() => setSearch(true)} aria-label="Search screens and pages"><Icon name="search" size={18} /><span>Search screens and pages</span><kbd>⌘K</kbd></button>
          <div className="a-tools">
            <a href="/" target="_blank" rel="noreferrer" className="a-btn ghost sp-view" aria-label="View website"><Icon name="globe" size={18} /><span>View website</span></a>
            <button type="button" className="a-icon ring" onClick={theme} aria-label={dark ? "Use light mode" : "Use dark mode"} title={dark ? "Light mode" : "Dark mode"}><Icon name={dark ? "sun" : "moon"} /></button>
            <button type="button" className="a-me" popoverTarget="sp-account" aria-label="Your account"><span className="a-avatar">{initial}</span><Icon name="down" size={16} /></button>
            <div id="sp-account" popover="auto" className="a-menu">
              <p><b>{user.email}</b><span className="a-muted">{user.owner ? "Owner" : "Staff"}</span></p>
              {user.owner && <Link href="/seopanel/settings">Global Settings</Link>}
              <form action={seoLogout}><button className="a-btn ghost">Sign out</button></form>
            </div>
          </div>
        </header>
        {menu && <button type="button" className="sp-veil" aria-label="Close menu" onClick={() => setMenu(false)} />}
        <aside className={`sp-side ${menu ? "open" : ""}`}>
          <nav aria-label="SEO panel screens">
            {SCREENS.map((g) => (
              <div key={g.group}>
                <p>{g.group}</p>
                {g.items.filter((i) => user.owner || !i.owner).map((i) => (
                  <Link key={i.href} href={i.href} aria-current={on(i.href) ? "page" : undefined} title={i.label}><Icon name={i.icon} size={18} /><span>{i.label}</span></Link>
                ))}
              </div>
            ))}
          </nav>
        </aside>
        <main id="main" className="a-main">{children}</main>
      </div>
      {search && <Palette pages={pages} owner={user.owner} onClose={() => setSearch(false)} />}
    </div>
  );
}
