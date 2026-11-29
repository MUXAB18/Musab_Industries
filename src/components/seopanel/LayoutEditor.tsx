"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveLayout } from "@/app/seopanel/actions/site";
import type { FooterLayout, HeaderLayout, NavLink } from "@/lib/seo/layout";
import { useSave } from "./useSave";

function Links<T extends NavLink>({ title, items, onChange, note, max }: { title: string; items: T[]; onChange: (v: T[]) => void; note?: boolean; max: number }) {
  const set = (i: number, next: Record<string, string>) => onChange(items.map((x, k) => (k === i ? { ...x, ...next } : x)));
  const move = (i: number, by: number) => { const next = [...items]; const [x] = next.splice(i, 1); next.splice(i + by, 0, x); onChange(next); };
  return (
    <fieldset className="a-set"><legend>{title}</legend>
      <ul className="sp-rows">{items.map((l, i) => (
        <li key={i}>
          <label>Words<input value={l.label} onChange={(e) => set(i, { label: e.target.value })} /></label>
          <label>Address<input value={l.href} onChange={(e) => set(i, { href: e.target.value })} /></label>
          {note && <label>Short line under it<input value={(l as unknown as { note?: string }).note ?? ""} onChange={(e) => set(i, { note: e.target.value })} /></label>}
          <button type="button" className="sp-mini" aria-label={`Move ${l.label} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
          <button type="button" className="sp-mini" aria-label={`Move ${l.label} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
          <button type="button" className="sp-mini" onClick={() => onChange(items.filter((_, k) => k !== i))}>Remove</button>
        </li>
      ))}</ul>
      <button type="button" className="sp-mini" disabled={items.length >= max} onClick={() => onChange([...items, { label: "", href: "" } as T])}>Add a link</button>
    </fieldset>
  );
}

function Part<T extends object>({ slug, part, initial, custom, children }: { slug: string; part: "header" | "footer"; initial: T; custom: boolean; children: (v: T, set: <K extends keyof T>(k: K, x: T[K]) => void) => React.ReactNode }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const dirty = JSON.stringify(value) !== saved;
  const { message, busy, submit } = useSave(dirty, () => saveLayout(slug, part, JSON.stringify(value)), () => { setSaved(JSON.stringify(value)); router.refresh(); });
  return (
    <section className="a-card">
      <header className="d-head"><h2>{part === "header" ? "Header" : "Footer"}</h2><span className={`a-badge ${custom ? "s-active" : ""}`}>{custom ? "Changed" : "Original"}</span></header>
      {children(value, (k, x) => setValue((v) => ({ ...v, [k]: x })))}
      <div className="sp-save">
        <p className={message && !message.ok ? "bad" : ""} role="status">{busy ? "Saving…" : message && (!message.ok || !dirty) ? message.message : dirty ? "Unsaved changes." : "Saved."}</p>
        <button type="button" className="a-btn" disabled={!dirty || busy} onClick={() => submit()}>Save {part}</button>
        {custom && <button type="button" className="a-btn danger" disabled={busy} onClick={() => window.confirm(`Reset this ${part} to the original?`) && submit(() => saveLayout(slug, part, null), () => window.location.reload())}>Reset to original</button>}
      </div>
    </section>
  );
}

export default function LayoutEditor({ slug, header, footer, custom }: { slug: string; header: HeaderLayout; footer: FooterLayout; custom: { header: boolean; footer: boolean } }) {
  const input = (label: string, value: string, onChange: (v: string) => void, placeholder = "") => <label>{label}<input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;
  return (
    <>
      <Part slug={slug} part="header" initial={header} custom={custom.header}>
        {(h, set) => <>
          {input("Logo picture address", h.logo, (v) => set("logo", v))}
          <Links title="Menu labels in the top bar (up to 7)" items={h.bar} onChange={(v) => set("bar", v)} max={7} />
          <Links title="Drop-down menu: product types, company pages and more" items={h.menu} onChange={(v) => set("menu", v)} note max={16} />
          <div className="a-row">{input("Main button words", h.button.label, (v) => set("button", { ...h.button, label: v }))}{input("Main button address", h.button.href, (v) => set("button", { ...h.button, href: v }))}</div>
        </>}
      </Part>
      <Part slug={slug} part="footer" initial={footer} custom={custom.footer}>
        {(f, set) => <>
          <div className="a-row">{input("Logo picture address", f.logo, (v) => set("logo", v), "Empty for no logo")}{input("Tagline", f.tagline, (v) => set("tagline", v))}</div>
          <label>Address<textarea rows={2} value={f.address} onChange={(e) => set("address", e.target.value)} /></label>
          <div className="a-row">{input("Map link", f.map, (v) => set("map", v), "https://maps.google.com/…")}{input("Phone", f.phone, (v) => set("phone", v))}{input("Email (empty uses the website contact)", f.email, (v) => set("email", v))}</div>
          {f.columns.map((c, i) => (
            <fieldset key={i} className="a-set"><legend>Link column {i + 1}</legend>
              {input("Heading", c.title, (v) => set("columns", f.columns.map((x, k) => (k === i ? { ...x, title: v } : x))))}
              <Links title="Links" items={c.links} onChange={(v) => set("columns", f.columns.map((x, k) => (k === i ? { ...x, links: v } : x)))} max={20} />
              <button type="button" className="sp-mini" onClick={() => set("columns", f.columns.filter((_, k) => k !== i))}>Remove column</button>
            </fieldset>
          ))}
          {f.columns.length < 4 && <button type="button" className="sp-mini" onClick={() => set("columns", [...f.columns, { title: "", links: [{ label: "", href: "" }] }])}>Add a column</button>}
          <label>Highlights, one per line<textarea rows={3} value={f.highlights} onChange={(e) => set("highlights", e.target.value)} /></label>
          {input("Copyright line ({year} becomes the current year)", f.copyright, (v) => set("copyright", v))}
          <Links title="Legal links" items={f.legal} onChange={(v) => set("legal", v)} max={10} />
          {input("Payment methods shown, separated by commas", f.payments, (v) => set("payments", v), "List only methods you accept")}
        </>}
      </Part>
    </>
  );
}
