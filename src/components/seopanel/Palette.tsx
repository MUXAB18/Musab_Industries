"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon, { type IconName } from "@/components/admin/icons";
import { SCREENS } from "./screens";

export type PageHit = { path: string; label: string; section: string };
type Row = { key: string; label: string; note: string; icon: IconName; href: string; page?: string };
const q = (path: string) => `?path=${encodeURIComponent(path)}`;

export default function Palette({ pages, owner, onClose }: { pages: PageHit[]; owner: boolean; onClose: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (s: string) => words.every((w) => s.toLowerCase().includes(w));
  const rows: Row[] = [
    ...SCREENS.flatMap((g) => g.items.filter((i) => owner || !i.owner).map((i) => ({ key: i.href, label: i.label, note: g.group, icon: i.icon, href: i.href }))).filter((r) => match(`${r.label} ${r.note}`)),
    ...pages.filter((p) => match(`${p.label} ${p.path} ${p.section}`)).map((p) => ({ key: p.path, label: p.label, note: `${p.section} · ${p.path}`, icon: "page" as IconName, href: `/seopanel/pages/edit${q(p.path)}`, page: p.path })),
  ].slice(0, 40);
  const go = (href: string) => { onClose(); router.push(href); };
  return (
    <dialog ref={box} className="sp-palette" onClose={onClose} onClick={(e) => e.target === box.current && onClose()} aria-label="Search">
      <input autoFocus value={text} onChange={(e) => { setText(e.target.value); setAt(0); }} placeholder="Type a screen or a page" aria-label="Search screens and pages"
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((a) => (rows.length ? (a + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length : 0)); }
          if (e.key === "Enter" && rows[at]) { e.preventDefault(); go(rows[at].href); }
        }} />
      <ul>
        {rows.map((r, i) => (
          <li key={r.key} className={i === at ? "on" : ""} onMouseEnter={() => setAt(i)} ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}>
            <button type="button" onClick={() => go(r.href)}><Icon name={r.icon} size={18} /><span><b>{r.label}</b><small>{r.note}</small></span></button>
            {r.page && <div>
              <button type="button" onClick={() => go(`/seopanel/content${q(r.page!)}`)}>Content</button>
              <button type="button" onClick={() => go(`/seopanel/links${q(r.page!)}`)}>Links</button>
              <button type="button" onClick={() => go(`/seopanel/analyzer${q(r.page!)}`)}>Analyze</button>
            </div>}
          </li>
        ))}
        {!rows.length && <li className="none">Nothing found.</li>}
      </ul>
    </dialog>
  );
}
