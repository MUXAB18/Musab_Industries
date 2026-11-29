"use client";
import { useEffect, useRef, useState } from "react";
import { sanitize } from "@/lib/seo/html";

type Library = { url: string; name: string };
const BLOCKS: [string, string][] = [["p", "Paragraph"], ["h1", "Heading 1"], ["h2", "Heading 2"], ["h3", "Heading 3"], ["blockquote", "Quote"], ["callout", "Callout"], ["lead", "Lead paragraph"]];

/** Rich text with a visual and an HTML mode. Whatever is typed or pasted is reduced to a short list of safe tags. */
export default function RichText({ value, onChange, label }: { value: string; onChange: (html: string) => void; label: string }) {
  const area = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState(false);
  const [library, setLibrary] = useState<Library[] | null>(null);
  const range = useRef<Range | null>(null);
  // The visual box is filled only when the value changes from outside, so the cursor stays where it is while typing.
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!source && area.current && value !== last.current) { area.current.innerHTML = sanitize(value); last.current = value; }
  }, [value, source]);
  const changed = () => { const html = area.current?.innerHTML ?? ""; last.current = html; onChange(html); };
  const keep = () => { const s = window.getSelection(); if (s?.rangeCount && area.current?.contains(s.anchorNode)) range.current = s.getRangeAt(0).cloneRange(); };
  const back = () => { area.current?.focus(); if (range.current) { const s = window.getSelection()!; s.removeAllRanges(); s.addRange(range.current); } };
  // The browser's own editing commands keep undo and redo working.
  const run = (command: string, arg?: string) => { back(); document.execCommand(command, false, arg); keep(); changed(); };
  const here = () => { const n = range.current?.startContainer; return (n instanceof Element ? n : n?.parentElement) ?? null; };

  const blockType = (kind: string) => {
    if (kind === "callout" || kind === "lead") {
      run("formatBlock", kind === "lead" ? "p" : "div");
      const el = here()?.closest(kind === "lead" ? "p" : "div");
      if (el && el !== area.current && area.current?.contains(el)) { el.className = kind === "lead" ? "lead" : "callout"; changed(); }
    } else { run("formatBlock", kind); const el = here()?.closest(kind); if (el && kind === "p") { el.removeAttribute("class"); changed(); } }
  };
  const link = () => {
    back();
    const a = here()?.closest("a");
    const url = window.prompt("Link address (https://, /page, mailto: or tel:). Leave empty to remove the link.", a?.getAttribute("href") ?? "https://");
    if (url === null) return;
    if (a && area.current?.contains(a)) { const r = document.createRange(); r.selectNodeContents(a); range.current = r; }
    if (!url.trim()) return run("unlink");
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)\S+$/i.test(url.trim())) return window.alert("That address is not one a link can use.");
    if (window.getSelection()?.isCollapsed) { const t = document.createElement("a"); t.href = url.trim(); t.textContent = url.trim(); return run("insertHTML", t.outerHTML); }
    run("createLink", url.trim());
  };
  const picture = (src: string) => {
    if (!/^(https?:\/\/|\/)\S+$/i.test(src)) return window.alert("A picture address starts with https:// or /.");
    const img = document.createElement("img");
    img.src = src; img.alt = window.prompt("Describe the picture for people who cannot see it.") ?? "";
    setLibrary(null); run("insertHTML", img.outerHTML);
  };
  const openLibrary = async () => {
    keep();
    if (library) return setLibrary(null);
    const res = await fetch("/seopanel/api/media").catch(() => null);
    setLibrary(res?.ok ? await res.json() : []);
  };
  const paste = (e: React.ClipboardEvent) => {
    const html = e.clipboardData.getData("text/html");
    if (!html) return;
    e.preventDefault();
    // Word and Google Docs carry styles and wrappers; headings, lists, emphasis and links are kept.
    const doc = new DOMParser().parseFromString(html, "text/html");
    for (const s of doc.querySelectorAll<HTMLElement>("span,b,i")) {
      const st = s.getAttribute("style") ?? "";
      if (s.tagName === "B" && /font-weight:\s*normal/i.test(st)) { s.replaceWith(...s.childNodes); continue; }
      if (s.tagName !== "SPAN") continue;
      let wrap: Element | null = null;
      if (/font-weight:\s*(bold|[6-9]00)/i.test(st)) wrap = doc.createElement("strong");
      if (/font-style:\s*italic/i.test(st)) { const em = doc.createElement("em"); if (wrap) em.append(wrap); wrap ??= em; }
      if (wrap) { (wrap.firstElementChild ?? wrap).append(...s.childNodes); s.replaceWith(wrap); }
    }
    run("insertHTML", sanitize(doc.body.innerHTML.replace(/<!--[\s\S]*?-->/g, "")));
  };
  const button = (text: string, title: string, act: () => void) => <button type="button" title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={act} disabled={source}>{text}</button>;
  return (
    <div className="sp-rich">
      <div className="sp-bar" role="toolbar" aria-label={`Formatting for ${label}`}>
        <select aria-label="Text style" value="" disabled={source} onMouseDown={keep} onChange={(e) => blockType(e.target.value)}><option value="" disabled>Style</option>{BLOCKS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        {button("B", "Bold", () => run("bold"))}{button("I", "Italic", () => run("italic"))}{button("U", "Underline", () => run("underline"))}
        {button("• List", "Bulleted list", () => run("insertUnorderedList"))}{button("1. List", "Numbered list", () => run("insertOrderedList"))}
        {button("Link", "Add, change or remove a link", () => { keep(); link(); })}{button("Image", "Insert a picture", openLibrary)}
        {button("Line", "Horizontal line", () => run("insertHorizontalRule"))}{button("Clear", "Remove formatting", () => { run("removeFormat"); run("formatBlock", "p"); })}
        {button("Undo", "Undo", () => run("undo"))}{button("Redo", "Redo", () => run("redo"))}
        <button type="button" aria-pressed={source} onClick={() => { if (source) { last.current = null; onChange(sanitize(value)); } setSource(!source); }}>HTML</button>
      </div>
      {library && !source && (
        <div className="sp-bar">
          <button type="button" onClick={() => { const u = window.prompt("Picture address", "https://"); if (u) picture(u.trim()); }}>From an address</button>
          {library.length > 0 && <select aria-label="Pictures in the media library" value="" onChange={(e) => picture(e.target.value)}><option value="" disabled>From the media library</option>{library.map((m) => <option key={m.url} value={m.url}>{m.name}</option>)}</select>}
        </div>
      )}
      {source ? <textarea aria-label={`${label}, HTML`} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
        : <div ref={area} className="sp-area" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label} onInput={changed} onKeyUp={keep} onMouseUp={keep} onBlur={keep} onPaste={paste} />}
    </div>
  );
}
