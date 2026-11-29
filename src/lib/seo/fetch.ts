// Reads pages of this website, and only this website, the way a search engine would.
import { mainUrl } from "@/config/businesses";
import { clean, find, parse, textOf, type Element, type Node, isElement } from "./html";

const base = () => (process.env.SEO_FETCH_BASE || mainUrl()).replace(/\/$/, "");

export async function fetchPage(path: string, method: "GET" | "HEAD" = "GET") {
  if (!/^\/(?!\/)[^\s\\]*$/.test(path)) throw new Error("Enter a page address on this website, starting with /.");
  const url = new URL(path, `${base()}/`);
  if (url.origin !== new URL(base()).origin) throw new Error("Only pages of this website can be checked.");
  const started = Date.now();
  let res: Response;
  // Redirects are reported rather than followed.
  try { res = await fetch(url, { method, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "MusabSEOPanel" } }); }
  catch { throw new Error(`Could not open ${url.href}. Check that NEXT_PUBLIC_SITE_URL (or SEO_FETCH_BASE) is the address this website runs on.`); }
  const html = method === "GET" && res.headers.get("content-type")?.includes("html") ? await res.text() : "";
  return { status: res.status, ms: Date.now() - started, location: res.headers.get("location"), html, url: url.href };
}

/** Several pages at a time, so a scan finishes without flooding the server. */
export async function pool<T, R>(items: T[], size: number, work: (item: T) => Promise<R>) {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(work))));
  return out;
}

export const bodyOf = (root: Element) => find(root, (e) => e.tag === "body")[0] ?? root;
export function pageImages(html: string) {
  const seen = new Map<string, string>();
  for (const img of find(parse(html), (e) => e.tag === "img")) if (img.attrs.src && !img.attrs.src.startsWith("data:") && !seen.has(img.attrs.src)) seen.set(img.attrs.src, img.attrs.alt ?? "");
  return [...seen].map(([src, alt]) => ({ src, alt }));
}
export function builtInSchema(html: string) {
  const out: Record<string, string> = {};
  for (const s of find(parse(html), (e) => e.tag === "script" && !!e.attrs["data-seo"])) {
    const raw = s.children.map((c) => ("text" in c ? c.text : "")).join("");
    try { out[s.attrs["data-seo"]] = JSON.stringify(JSON.parse(raw), null, 2); } catch { out[s.attrs["data-seo"]] = raw; }
  }
  return out;
}

export type TextItem = { kind: "text" | "placeholder" | "alt"; section: string; tag: string; find: string; nth: number | null };
const SKIP = new Set(["script", "style", "noscript", "template", "textarea", "svg"]);
const label = (e: Element) => e.attrs["aria-label"] || clean(textOf(find(e, (x) => /^h[1-4]$/.test(x.tag))[0] ?? { text: "" })).slice(0, 60) || e.attrs.id || e.tag;
const TAGS: Record<string, string> = { h1: "Heading 1", h2: "Heading 2", h3: "Heading 3", h4: "Heading 4", p: "Paragraph", a: "Link", button: "Button", li: "List item", label: "Form label", option: "Form choice", dt: "Label", dd: "Value", summary: "Question", small: "Small text", figcaption: "Caption" };

/** Every text of a page in reading order, matching the way the browser counts them when a change is applied. */
export function pageTexts(html: string): TextItem[] {
  const out: TextItem[] = [], count = new Map<string, number>(), seenAttr = new Set<string>();
  const walk = (n: Node, section: string, tag: string) => {
    if (!isElement(n)) {
      const value = n.text.trim();
      if (!value) return;
      const nth = count.get(value) ?? 0;
      count.set(value, nth + 1);
      if (/[\p{L}\p{N}]/u.test(value)) out.push({ kind: "text", section, tag: TAGS[tag] ?? "Text", find: value, nth });
      return;
    }
    if (SKIP.has(n.tag) || "data-seo-skip" in n.attrs || /(^|\s)consent(\s|$)/.test(n.attrs.class ?? "")) return;
    const here = ["section", "header", "footer", "nav", "aside", "form"].includes(n.tag) ? (n.tag === "header" || n.tag === "footer" || n.tag === "nav" ? `${n.tag[0].toUpperCase()}${n.tag.slice(1)}` : label(n)) : section;
    for (const [attr, kind, name] of [["placeholder", "placeholder", "Form hint"], ["alt", "alt", "Picture description"]] as const) {
      const value = n.attrs[attr], find = kind === "alt" ? n.attrs.src : value;
      if (value && find && (kind !== "alt" || n.tag === "img") && !seenAttr.has(`${kind}:${find}`)) { seenAttr.add(`${kind}:${find}`); out.push({ kind, section: here, tag: name, find, nth: null }); if (kind === "alt") out[out.length - 1].tag = `${name}: ${value}`; }
    }
    for (const c of n.children) walk(c, here, TAGS[n.tag] ? n.tag : tag);
  };
  walk(bodyOf(parse(html)), "Page", "");
  return out;
}
