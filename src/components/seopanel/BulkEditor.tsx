"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveBulk } from "@/app/seopanel/actions/pages";
import { LIMITS } from "@/lib/seo/types";
import { useSave } from "./useSave";

export type BulkRow = { path: string; label: string; section: string; title: string; description: string; defaultTitle: string; defaultDescription: string };

export default function BulkEditor({ initial, sections }: { initial: BulkRow[]; sections: string[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [q, setQ] = useState("");
  const [section, setSection] = useState("");
  const changed = rows.filter((r) => { const s = saved.find((x) => x.path === r.path)!; return s.title !== r.title || s.description !== r.description; });
  const { message, busy, submit } = useSave(changed.length > 0, () => saveBulk(JSON.stringify(changed.map(({ path, title, description }) => ({ path, title, description })))), () => { setSaved(rows); router.refresh(); });
  const used = new Map<string, number>();
  for (const r of rows) { const t = (r.title || r.defaultTitle).toLowerCase(); used.set(t, (used.get(t) ?? 0) + 1); }
  const shown = rows.filter((r) => (!section || r.section === section) && (!q || `${r.label} ${r.path} ${r.title || r.defaultTitle} ${r.description || r.defaultDescription}`.toLowerCase().includes(q.toLowerCase())));
  const set = (path: string, next: Partial<BulkRow>) => setRows((old) => old.map((r) => (r.path === path ? { ...r, ...next } : r)));
  const count = (n: number, l: { min: number; max: number }) => <span className={`sp-count ${n < l.min || n > l.max ? "bad" : ""}`}>{n}/{l.max}</span>;
  return (
    <>
      <div className="a-card a-filters">
        <label className="a-grow">Search<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Page, title or description" /></label>
        <label>Section<select value={section} onChange={(e) => setSection(e.target.value)}><option value="">All sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</select></label>
        <p className="a-muted">{shown.length} pages</p>
      </div>
      <section className="a-card">
        <ul className="sp-list">
          {shown.map((r) => {
            const title = r.title || r.defaultTitle, description = r.description || r.defaultDescription, twice = (used.get(title.toLowerCase()) ?? 0) > 1;
            return (
              <li key={r.path} className={changed.includes(r) ? "edited" : ""}>
                <p><b>{r.label}</b> <span className="a-muted a-break">{r.path}</span> {twice && <span className="a-badge hot">Duplicate title</span>} <Link href={`/seopanel/pages/edit?path=${encodeURIComponent(r.path)}`}>Open</Link></p>
                <label>Title<input value={r.title} placeholder={r.defaultTitle} onChange={(e) => set(r.path, { title: e.target.value })} /></label>{count(title.length, LIMITS.title)}
                <label>Description<textarea rows={2} value={r.description} placeholder={r.defaultDescription} onChange={(e) => set(r.path, { description: e.target.value })} /></label>{count(description.length, LIMITS.description)}
              </li>
            );
          })}
        </ul>
      </section>
      <div className="sp-save">
        <p className={message && !message.ok ? "bad" : ""} role="status">{busy ? "Saving…" : changed.length ? `${changed.length} page(s) changed.${message && !message.ok ? ` ${message.message}` : ""}` : message?.message ?? "Empty boxes use the built-in text shown in grey."}</p>
        <button type="button" className="a-btn" disabled={!changed.length || busy} onClick={() => submit()}>Save all (⌘S)</button>
        {changed.length > 0 && <button type="button" className="a-btn ghost" onClick={() => setRows(saved)}>Discard</button>}
      </div>
    </>
  );
}
