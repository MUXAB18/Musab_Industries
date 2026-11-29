"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveContentData, saveContentEdits } from "@/app/seopanel/actions/edits";
import type { Edit, PageContent } from "@/lib/seo/site-types";
import type { TextItem } from "@/lib/seo/fetch";
import { useSave } from "./useSave";

export type DataParts = { faqs?: { q: string; a: string }[]; steps?: { title: string; text: string }[]; blurbs?: { id: string; label: string; text: string }[] };
type Props = { path: string; items: TextItem[]; edits: Edit[]; other: Edit[]; parts: DataParts; saved: PageContent; error: string };

const keyOf = (kind: string, find: string, nth: number | null) => `${kind}|${nth ?? ""}|${find}`;

export default function ContentEditor({ path, items, edits, other, parts, saved, error }: Props) {
  const hasData = !!(parts.faqs || parts.steps || parts.blurbs);
  const [tab, setTab] = useState<"text" | "images" | "data">("text");
  return (
    <>
      <div className="a-tabs" role="tablist" aria-label="Kind of content">
        {([["text", "Page text"], ["images", "Images"], ...(hasData ? [["data", "Page data"]] : [])] as [typeof tab, string][]).map(([v, t]) => <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)}>{t}</button>)}
      </div>
      {error && <p className="a-flash bad">{error}</p>}
      <Changes path={path} items={items} edits={edits} other={other} tab={tab} />
      {tab === "data" && <PageData path={path} parts={parts} saved={saved} />}
    </>
  );
}

function Changes({ path, items, edits, other, tab }: { path: string; items: TextItem[]; edits: Edit[]; other: Edit[]; tab: string }) {
  const router = useRouter();
  const start = () => Object.fromEntries(edits.map((e) => [keyOf(e.kind, e.find, e.nth), e.to]));
  const [values, setValues] = useState<Record<string, string>>(start);
  const [saved, setSaved] = useState(JSON.stringify(start()));
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  const dirty = JSON.stringify(values) !== saved;
  // A saved change stays listed even if its text is no longer on the page.
  const all: TextItem[] = [...items, ...edits.filter((e) => !items.some((i) => keyOf(i.kind, i.find, i.nth) === keyOf(e.kind, e.find, e.nth)))
    .map((e) => ({ kind: e.kind === "src" ? ("alt" as const) : (e.kind as TextItem["kind"]), section: "No longer found on the page", tag: e.kind === "src" ? "Picture replacement" : "Saved change", find: e.find, nth: e.nth }))];
  const build = (): Edit[] => Object.entries(values).map(([key, to]) => {
    const [kind, nth, ...rest] = key.split("|"), find = rest.join("|");
    const old = edits.find((e) => keyOf(e.kind, e.find, e.nth) === key);
    return { id: old?.id ?? Math.random().toString(36).slice(2, 10), tool: kind === "alt" || kind === "src" ? "images" : "content", kind: kind as Edit["kind"], path, find, nth: nth === "" ? null : Number(nth), to, newTab: false, nofollow: false };
  });
  const { message, busy, submit } = useSave(dirty, () => saveContentEdits(path, JSON.stringify(build())), () => { setSaved(JSON.stringify(values)); router.refresh(); });

  // Live preview: the page in the frame is sent the unsaved changes as they are typed.
  const frame = useRef<HTMLIFrameElement>(null);
  const preview = JSON.stringify([...other, ...build().filter((e) => e.to.trim() || e.kind === "alt")]);
  const send = () => frame.current?.contentWindow?.postMessage({ type: "seo-preview", edits: JSON.parse(preview) }, window.location.origin);
  useEffect(() => { const t = setTimeout(send, 250); return () => clearTimeout(t); }); // eslint-disable-line react-hooks/exhaustive-deps

  const put = (key: string, original: string, v: string) => setValues((old) => { const next = { ...old }; if (v === original) delete next[key]; else next[key] = v; return next; });
  const wanted = (i: TextItem) => (tab === "images" ? i.kind === "alt" : i.kind !== "alt");
  const shown = all.filter((i) => wanted(i) && (!q || `${i.find} ${i.tag} ${values[keyOf(i.kind, i.find, i.nth)] ?? ""}`.toLowerCase().includes(q.toLowerCase())) && (!only || keyOf(i.kind, i.find, i.nth) in values || (tab === "images" && keyOf("src", i.find, null) in values)));
  const sections = [...new Set(shown.map((i) => i.section))];
  if (tab === "data") return null;
  return (
    <div className="sp-live">
      <div>
        <div className="a-card a-filters">
          <label className="a-grow">Search<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <label className="a-check"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Edited only</label>
        </div>
        <p className="a-flash">These changes are applied in the visitor’s browser after the page loads. They are not in the page source, so for search engines use Page SEO or Page data.</p>
        {sections.map((section) => (
          <section key={section} className="a-card">
            <h2>{section}</h2>
            <ul className="sp-list">
              {shown.filter((i) => i.section === section).map((i) => {
                if (tab === "images") {
                  const alt = keyOf("alt", i.find, null), src = keyOf("src", i.find, null), was = i.tag.startsWith("Picture description: ") ? i.tag.slice(21) : "";
                  return (
                    <li key={alt} className={alt in values || src in values ? "edited" : ""}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={values[src] || i.find} alt="" style={{ maxHeight: 90, objectFit: "contain", justifySelf: "start" }} />
                      <small className="a-muted">{i.find}</small>
                      <label>Description (alt text)<input value={values[alt] ?? was} onChange={(e) => put(alt, was, e.target.value)} /></label>
                      <label>Replace with the picture at<input value={values[src] ?? ""} placeholder="Leave empty to keep this picture" onChange={(e) => put(src, "", e.target.value)} /></label>
                    </li>
                  );
                }
                const key = keyOf(i.kind, i.find, i.nth), changed = key in values;
                return (
                  <li key={key} className={changed ? "edited" : ""}>
                    <label>{i.tag}<textarea rows={Math.min(6, Math.max(1, Math.ceil((values[key] ?? i.find).length / 44)))} value={values[key] ?? i.find} onChange={(e) => put(key, i.find, e.target.value)} /></label>
                    {changed && <div className="a-row"><span className="a-muted a-grow">Was: {i.find}</span><button type="button" className="sp-mini" onClick={() => put(key, i.find, i.find)}>Reset</button></div>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!shown.length && <p className="a-muted">Nothing to show.</p>}
        <div className="sp-save">
          <p className={message && !message.ok ? "bad" : ""} role="status">{busy ? "Saving…" : dirty ? `Unsaved changes.${message && !message.ok ? ` ${message.message}` : ""}` : message?.message ?? `${Object.keys(values).length} change(s) saved.`}</p>
          <button type="button" className="a-btn" disabled={!dirty || busy} onClick={() => submit()}>Save (⌘S)</button>
          {dirty && <button type="button" className="a-btn ghost" onClick={() => setValues(JSON.parse(saved))}>Discard</button>}
          {Object.keys(values).length > 0 && <button type="button" className="a-btn danger" onClick={() => window.confirm("Put every text and picture on this page back? Press Save afterwards.") && setValues({})}>Reset all</button>}
        </div>
      </div>
      <section className="a-card sp-frame"><iframe ref={frame} src={path} title="Live preview of the page" onLoad={() => setTimeout(send, 400)} /></section>
    </div>
  );
}

function PageData({ path, parts, saved }: { path: string; parts: DataParts; saved: PageContent }) {
  const router = useRouter();
  const start = { faqs: parts.faqs ?? [], steps: parts.steps ?? [], blurbs: Object.fromEntries((parts.blurbs ?? []).map((b) => [b.id, saved.blurbs?.[b.id] ?? b.text])) };
  const [data, setData] = useState(start);
  const [kept, setKept] = useState(JSON.stringify(start));
  const dirty = JSON.stringify(data) !== kept;
  const payload = () => ({ ...(parts.faqs ? { faqs: data.faqs } : {}), ...(parts.steps ? { steps: data.steps } : {}), ...(parts.blurbs ? { blurbs: data.blurbs } : {}) });
  const { message, busy, submit } = useSave(dirty, () => saveContentData(path, JSON.stringify(payload())), () => { setKept(JSON.stringify(data)); router.refresh(); });
  return (
    <>
      <p className="a-flash">Page data is written into the page on the server, so search engines read it.</p>
      {parts.faqs && (
        <section className="a-card"><h2>Questions and answers</h2>
          <ul className="sp-list">{data.faqs.map((f, i) => (
            <li key={i}>
              <label>Question<input value={f.q} onChange={(e) => setData({ ...data, faqs: data.faqs.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)) })} /></label>
              <label>Answer<textarea rows={3} value={f.a} onChange={(e) => setData({ ...data, faqs: data.faqs.map((x, k) => (k === i ? { ...x, a: e.target.value } : x)) })} /></label>
              <button type="button" className="sp-mini" onClick={() => setData({ ...data, faqs: data.faqs.filter((_, k) => k !== i) })}>Remove</button>
            </li>
          ))}</ul>
          <button type="button" className="sp-mini" onClick={() => setData({ ...data, faqs: [...data.faqs, { q: "", a: "" }] })}>Add a question</button>
        </section>
      )}
      {parts.steps && (
        <section className="a-card"><h2>Process steps</h2>
          <ul className="sp-list">{data.steps.map((s, i) => (
            <li key={i}>
              <label>Step {i + 1} name<input value={s.title} onChange={(e) => setData({ ...data, steps: data.steps.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)) })} /></label>
              <label>What happens<textarea rows={2} value={s.text} onChange={(e) => setData({ ...data, steps: data.steps.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })} /></label>
            </li>
          ))}</ul>
        </section>
      )}
      {parts.blurbs && (
        <section className="a-card"><h2>Product type summaries</h2>
          {parts.blurbs.map((b) => <label key={b.id}>{b.label}<input value={data.blurbs[b.id]} onChange={(e) => setData({ ...data, blurbs: { ...data.blurbs, [b.id]: e.target.value } })} /></label>)}
        </section>
      )}
      <div className="sp-save">
        <p className={message && !message.ok ? "bad" : ""} role="status">{busy ? "Saving…" : dirty ? "Unsaved changes." : message?.message ?? "Saved."}</p>
        <button type="button" className="a-btn" disabled={!dirty || busy} onClick={() => submit()}>Save (⌘S)</button>
        <button type="button" className="a-btn danger" disabled={busy} onClick={() => window.confirm("Go back to the built-in content of this page?") && submit(() => saveContentData(path, "{}"), () => window.location.reload())}>Reset page data</button>
      </div>
    </>
  );
}
