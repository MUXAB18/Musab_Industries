import { mainUrl } from "@/config/businesses";
import { fetchPage, pool, bodyOf } from "./fetch";
import { clean, find, parse, textOf } from "./html";

const STOP = new Set("the a an and or of to in for on with is are be by from at as it we you your our this that".split(" "));

export async function analyze(path: string, keyword: string) {
  const got = await fetchPage(path);
  const root = parse(got.html), body = bodyOf(root);
  const meta = (key: string) => find(root, (e) => e.tag === "meta" && (e.attrs.name === key || e.attrs.property === key))[0]?.attrs.content ?? "";
  const metas = (prefix: string) => find(root, (e) => e.tag === "meta" && (e.attrs.property ?? e.attrs.name ?? "").startsWith(prefix)).map((e) => [e.attrs.property ?? e.attrs.name, e.attrs.content ?? ""] as [string, string]);
  const headings = (tag: string) => find(body, (e) => e.tag === tag).map((e) => clean(textOf(e))).filter(Boolean);
  const text = clean(textOf(body)), words = text.split(" ").filter((w) => /[\p{L}\p{N}]/u.test(w));
  const images = find(body, (e) => e.tag === "img");
  const anchors = find(body, (e) => e.tag === "a" && !!e.attrs.href && !/^(#|mailto:|tel:|javascript:)/i.test(e.attrs.href));
  const here = new URL(got.url), site = new URL(mainUrl());
  const links = anchors.map((a) => { try { return new URL(a.attrs.href, here); } catch { return null; } }).filter((u): u is URL => !!u);
  const internal = links.filter((u) => u.host === here.host || u.host === site.host);
  const unique = [...new Set(internal.map((u) => u.pathname))].slice(0, 25);
  const checked = await pool(unique, 5, async (p) => {
    try { const r = await fetchPage(p, "HEAD"); return { path: p, status: r.status }; } catch { return { path: p, status: 0 }; }
  });
  const types: string[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") { const t = (v as Record<string, unknown>)["@type"]; if (typeof t === "string") types.push(t); Object.values(v).forEach(walk); }
  };
  let badJson = 0;
  for (const s of find(root, (e) => e.tag === "script" && e.attrs.type === "application/ld+json")) {
    try { walk(JSON.parse(s.children.map((c) => ("text" in c ? c.text : "")).join(""))); } catch { badJson++; }
  }
  const title = clean(textOf({ tag: "x", attrs: {}, children: find(root, (e) => e.tag === "title")[0]?.children ?? [] }));
  const description = meta("description");
  const k = keyword.trim().toLowerCase();
  const times = k ? text.toLowerCase().split(k).length - 1 : 0;
  const frequent = new Map<string, number>();
  for (const w of words.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, ""))) if (w.length > 2 && !STOP.has(w)) frequent.set(w, (frequent.get(w) ?? 0) + 1);
  return {
    path, status: got.status, location: got.location, ms: got.ms, title, description,
    canonical: find(root, (e) => e.tag === "link" && e.attrs.rel === "canonical")[0]?.attrs.href ?? "",
    robots: meta("robots"), lang: find(root, (e) => e.tag === "html")[0]?.attrs.lang ?? "", viewport: meta("viewport"),
    h1: headings("h1"), h2: headings("h2"), h3: headings("h3"), words: words.length,
    images: images.length, noAlt: images.filter((i) => !("alt" in i.attrs)).map((i) => i.attrs.src),
    links: { internal: internal.length, external: links.length - internal.length, nofollow: anchors.filter((a) => /nofollow/.test(a.attrs.rel ?? "")).length },
    og: metas("og:"), twitter: metas("twitter:"), schema: types, badJson,
    keyword: k ? {
      word: keyword.trim(), times, density: words.length ? Math.round((times * k.split(/\s+/).length / words.length) * 1000) / 10 : 0,
      places: [["Title", title], ["Description", description], ["Main heading", headings("h1").join(" ")], ["Subheadings", headings("h2").join(" ")], ["First 100 words", words.slice(0, 100).join(" ")], ["Address", path.replace(/[-/]+/g, " ")], ["Picture descriptions", images.map((i) => i.attrs.alt ?? "").join(" ")]].map(([place, value]) => ({ place, found: value.toLowerCase().includes(k) })),
    } : null,
    top: [...frequent].sort((a, b) => b[1] - a[1]).slice(0, 12),
    broken: checked.filter((c) => c.status === 0 || c.status >= 400), redirected: checked.filter((c) => c.status >= 300 && c.status < 400), checked: checked.length,
  };
}
