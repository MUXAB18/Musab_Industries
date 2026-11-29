"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { removeRule, saveRule } from "@/app/seopanel/actions/edits";
import { textNodes } from "@/components/seo/apply-edits";
import type { Edit } from "@/lib/seo/site-types";
import type { PageHit } from "./Palette";
import { useSave } from "./useSave";

type Picked = { find: string; nth: number; inLink: boolean };
type Props = { mode: "text" | "links"; path: string; edits: Edit[]; pages: PageHit[] };
const newId = () => Math.random().toString(36).slice(2, 10);

/** Highlight words in the preview, then replace them (Text Editor) or turn them into a link (Page Links). */
export default function LiveRules({ mode, path, edits, pages }: Props) {
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);
  const [mine, setMine] = useState(false); // show the preview with saved changes
  const [picked, setPicked] = useState<Picked | null>(null);
  const [draft, setDraft] = useState<Edit | null>(null);
  const [note, setNote] = useState("");
  const links = mode === "links";
  const own = edits.filter((e) => e.tool === mode && (e.path === path || (!links && e.path === "*")));
  const { message, busy, submit } = useSave(!!draft, () => saveRule(JSON.stringify(draft)), () => { setDraft(null); setPicked(null); router.refresh(); });

  function read() {
    if (mine) return;
    const win = frame.current?.contentWindow, doc = frame.current?.contentDocument, sel = win?.getSelection();
    if (!doc || !sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0), node = range.startContainer;
    if (node !== range.endContainer || node.nodeType !== Node.TEXT_NODE) return setNote("Highlight words that sit together in one piece of text (not across two lines or styles).");
    const raw = node.nodeValue!.slice(range.startOffset, range.endOffset), find = raw.trim();
    if (!find) return;
    const offset = range.startOffset + raw.indexOf(find);
    // Which appearance of these words this is, counted the same way as when the change is applied.
    let nth = 0, found = false;
    for (const t of textNodes(doc.body)) {
      if (links && t.parentElement?.closest("a,button,label,summary")) { if (t === node) break; continue; }
      const v = t.nodeValue!;
      for (let i = v.indexOf(find); i >= 0; i = v.indexOf(find, i + find.length)) { if (t === node && i >= offset) { found = true; break; } nth++; }
      if (found) break;
    }
    const inLink = !!(node as Text).parentElement?.closest("a,button,label,summary");
    if (links && inLink) { setPicked(null); setDraft(null); return setNote("These words are already a link or a button. Choose plain text."); }
    if (!found) return setNote("Those words could not be matched. Try highlighting a whole word.");
    setNote(""); setPicked({ find, nth, inLink });
    setDraft({ id: newId(), tool: mode, kind: links ? "link" : "replace", path, find, nth, to: links ? "" : find, newTab: false, nofollow: false });
  }
  // The preview takes the same rules the website will, including the one being written.
  const send = () => {
    if (!mine) return;
    const list = [...edits.filter((e) => e.id !== draft?.id), ...(draft?.to ? [draft] : [])];
    frame.current?.contentWindow?.postMessage({ type: "seo-preview", edits: list }, window.location.origin);
  };
  useEffect(() => { const t = setTimeout(send, 200); return () => clearTimeout(t); }); // eslint-disable-line react-hooks/exhaustive-deps
  // The frame may finish loading before this screen is ready, so it is looked at until the listeners are in place.
  const latest = useRef(read);
  latest.current = read;
  useEffect(() => {
    const attach = () => {
      const doc = frame.current?.contentDocument as (Document & { spReady?: boolean }) | null | undefined;
      if (!doc || doc.readyState !== "complete" || doc.location.href === "about:blank" || doc.spReady) return;
      doc.spReady = true;
      if (!mine) {
        const later = () => setTimeout(() => latest.current(), 0);
        doc.addEventListener("mouseup", later); doc.addEventListener("keyup", later); doc.addEventListener("touchend", later);
        // Links in the preview stay on this page, so a selection can be made on them.
        doc.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) { e.preventDefault(); e.stopPropagation(); } }, true);
      }
      setTimeout(send, 400);
    };
    attach();
    const timer = setInterval(attach, 500);
    return () => clearInterval(timer);
  });
  const set = (next: Partial<Edit>) => setDraft((d) => (d ? { ...d, ...next } : d));
  const external = !!draft && links && !pages.some((p) => p.path === draft.to);
  return (
    <div className="sp-live">
      <div>
        <p className="a-flash">{links ? "Highlight a word in the preview to turn it into a link." : "Highlight text in the preview to replace it."} Changes are applied in the visitor’s browser after the page loads and are not in the page source.</p>
        {note && <p className="a-flash bad" role="alert">{note}</p>}
        {mine && <p className="a-muted">You are seeing the page with your changes. Switch it off to highlight new words.</p>}
        {draft ? (
          <section className="a-card">
            <h2>{own.some((e) => e.id === draft.id) ? "Change" : links ? "New link" : "Replace text"}</h2>
            <p className="a-break">Selected: <b>{draft.find}</b></p>
            {links ? <>
              <label>Page on this website<select value={external ? "" : draft.to} onChange={(e) => set({ to: e.target.value })}><option value="">Another address (type it below)</option>{pages.map((p) => <option key={p.path} value={p.path}>{p.section}: {p.label}</option>)}</select></label>
              <label>Or an external address<input value={external ? draft.to : ""} placeholder="https://" onChange={(e) => set({ to: e.target.value })} /></label>
              <label className="a-check"><input type="checkbox" checked={draft.newTab} onChange={(e) => set({ newTab: e.target.checked })} /> Open in a new tab</label>
              <label className="a-check"><input type="checkbox" checked={draft.nofollow} onChange={(e) => set({ nofollow: e.target.checked })} /> Tell search engines not to follow it (nofollow)</label>
            </> : <>
              <label>Replace with<textarea rows={3} value={draft.to} onChange={(e) => set({ to: e.target.value })} /></label>
              <fieldset className="au-checks a-set"><legend>Where</legend>
                {([["one", "Only this one"], ["page", "Every match on this page"], ["site", "Every match on the whole website, header and footer included"]] as const).map(([v, t]) => (
                  <label key={v} className="a-check"><input type="radio" name="scope" checked={(draft.path === "*" ? "site" : draft.nth === null ? "page" : "one") === v} disabled={v === "one" && !picked && draft.nth === null}
                    onChange={() => set(v === "site" ? { path: "*", nth: null } : v === "page" ? { path, nth: null } : { path, nth: picked?.nth ?? draft.nth ?? 0 })} /> {t}</label>
                ))}
              </fieldset>
            </>}
            {message && !message.ok && <p className="a-flash bad" role="alert">{message.message}</p>}
            <div className="a-row"><button type="button" className="a-btn" disabled={busy || (links && !draft.to) || (!links && draft.to === draft.find)} onClick={() => submit()}>{busy ? "Saving…" : "Save (⌘S)"}</button><button type="button" className="a-btn ghost" onClick={() => { setDraft(null); setPicked(null); }}>Cancel</button></div>
          </section>
        ) : message && <p className={`a-flash ${message.ok ? "" : "bad"}`} role="status">{message.message}</p>}
        <section className="a-card">
          <h2>{links ? "Links on this page" : "Changes on this page"} ({own.length})</h2>
          {own.length ? <ul className="sp-list">{own.map((e) => (
            <li key={e.id} className={draft?.id === e.id ? "edited" : ""}>
              <span><b>{e.find}</b> → {e.to || <i>removed</i>}</span>
              <small className="a-muted">{e.path === "*" ? "Whole website" : e.nth === null ? "Every match on this page" : `Match ${e.nth + 1}`}{e.newTab ? " · new tab" : ""}{e.nofollow ? " · nofollow" : ""}</small>
              <div className="a-row"><button type="button" className="sp-mini" onClick={() => { setPicked(null); setDraft(e); }}>Edit</button><button type="button" className="sp-mini" disabled={busy} onClick={() => window.confirm("Remove this and bring back the original?") && submit(() => removeRule(e.id), () => { setDraft(null); router.refresh(); })}>{links ? "Remove" : "Revert"}</button></div>
            </li>
          ))}</ul> : <p className="a-muted">None yet.</p>}
        </section>
      </div>
      <section className="a-card sp-frame">
        <label className="a-check" style={{ padding: "10px 16px" }}><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Show with my changes</label>
        <iframe key={String(mine)} ref={frame} src={mine ? path : `${path}?seo-edits=off`} title="Live preview of the page" style={{ height: "calc(100% - 50px)" }} />
      </section>
    </div>
  );
}
