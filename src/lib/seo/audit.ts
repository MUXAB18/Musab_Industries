import { eq } from "drizzle-orm";
import { db, blogPosts, businesses as businessRows } from "@/db";
import { SLUGS, mainUrl, to } from "@/config/businesses";
import { overview } from "./overview";
import { getEdits, getLayouts, listRedirects, normalizePath } from "./store";
import { defaultFooter, defaultHeader } from "./layout";
import { find, parse } from "./html";
import { LIMITS } from "./types";
import { absolute } from "./meta";

export type Finding = { where: string; path?: string; note: string };
export type Group = { title: string; level: "error" | "warn" | "info"; help: string; items: Finding[] };

export async function audit(): Promise<Group[]> {
  const [{ rows }, all, edits, layouts, posts] = await Promise.all([
    overview(), listRedirects(), getEdits(), getLayouts(),
    db.select({ title: blogPosts.title, body: blogPosts.body, slug: blogPosts.slug, business: businessRows.slug }).from(blogPosts).innerJoin(businessRows, eq(businessRows.id, blogPosts.businessId)),
  ]);
  const page = (r: (typeof rows)[number], note: string): Finding => ({ where: r.page.label, path: r.page.path, note });
  const pick = (test: (r: (typeof rows)[number]) => boolean, note: (r: (typeof rows)[number]) => string) => rows.filter(test).map((r) => page(r, note(r)));
  const titles = new Map<string, typeof rows>();
  for (const r of rows) if (r.e.indexable) { const k = r.e.title.toLowerCase(); titles.set(k, [...(titles.get(k) ?? []), r]); }

  const active = all.filter((r) => r.enabled), bySource = new Map(active.map((r) => [r.source, r]));
  const local = (u: string) => { const s = u.startsWith(`${mainUrl()}/`) ? u.slice(mainUrl().length) : u; return s.startsWith("/") ? normalizePath(s) : ""; };
  const chains = active.flatMap((r) => {
    const hops = [r.source];
    let at = local(r.target);
    while (at && bySource.has(at) && !hops.includes(at) && hops.length < 12) { hops.push(at); at = local(bySource.get(at)!.target); }
    return hops.length > 1 ? [{ where: r.source, note: `${[...hops, at || r.target].join(" → ")}. ${hops.includes(at) ? "This is a loop." : "Point it straight at the last address."}` }] : [];
  });
  const live = active.filter((r) => rows.some((x) => x.page.path === r.source)).map((r) => ({ where: r.source, path: r.source, note: `A page exists here but visitors are sent to ${r.target}.` }));

  const html = (text: string) => find(parse(text), (e) => e.tag === "a" && !!e.attrs.href).map((e) => e.attrs.href);
  const links: [string, string][] = [
    ...SLUGS.flatMap((s) => {
      const h = layouts[s]?.header ?? defaultHeader(s), f = layouts[s]?.footer ?? defaultFooter(s);
      return [...h.bar, ...h.menu, h.button].map((l): [string, string] => [`${s} header: ${l.label}`, l.href]).concat([...f.columns.flatMap((c) => c.links), ...f.legal].map((l): [string, string] => [`${s} footer: ${l.label}`, l.href]));
    }),
    ...edits.filter((e) => e.kind === "link").map((e): [string, string] => [`Page link “${e.find}” on ${e.path}`, e.to]),
    ...rows.flatMap((r) => html(r.seo.extra).map((u): [string, string] => [`Extra content on ${r.page.path}`, u])),
    ...posts.flatMap((p) => html(p.body).map((u): [string, string] => [`Blog post ${to(p.business as "clothing")}/blog/${p.slug}`, u])),
  ];
  const stale = links.flatMap(([where, u]) => { const hit = bySource.get(local(u)); return hit ? [{ where, note: `Links to ${u}, which redirects to ${hit.target}.` }] : []; });
  const { title: t, description: d } = LIMITS;
  return [
    { title: "Hidden from search (noindex)", level: "info", help: "Check that each is hidden on purpose.", items: pick((r) => !r.e.indexable, () => "Search engines will not list this page.") },
    { title: "Missing titles", level: "error", help: "Every page needs a title.", items: pick((r) => !r.e.title, () => "No title.") },
    { title: "Short titles", level: "warn", help: `Aim for at least ${t.min} characters.`, items: pick((r) => !!r.e.title && r.e.title.length < t.min, (r) => `${r.e.title.length} characters: ${r.e.title}`) },
    { title: "Long titles", level: "warn", help: `Over ${t.max} characters may be cut.`, items: pick((r) => r.e.title.length > t.max, (r) => `${r.e.title.length} characters: ${r.e.title}`) },
    { title: "Missing descriptions", level: "error", help: "Write one for each page.", items: pick((r) => !r.e.description, () => "No description.") },
    { title: "Short descriptions", level: "warn", help: `Aim for at least ${d.min} characters.`, items: pick((r) => !!r.e.description && r.e.description.length < d.min, (r) => `${r.e.description.length} characters.`) },
    { title: "Long descriptions", level: "warn", help: `Over ${d.max} characters may be cut.`, items: pick((r) => r.e.description.length > d.max, (r) => `${r.e.description.length} characters.`) },
    { title: "Duplicate titles", level: "warn", help: "Each page should say something different.", items: [...titles.values()].filter((g) => g.length > 1).flatMap((g) => g.map((r) => page(r, `Same title as ${g.length - 1} other page(s): ${r.e.title}`))) },
    { title: "Canonical points elsewhere", level: "info", help: "These pages name another address as the original.", items: pick((r) => absolute(r.e.canonical) !== r.page.url, (r) => r.e.canonical) },
    { title: "Redirect chains", level: "warn", help: "Each redirect should go straight to its destination.", items: chains },
    { title: "Redirects on live pages", level: "warn", help: "The page cannot be reached while the redirect is on.", items: live },
    { title: "Links pointing at redirected addresses", level: "warn", help: "Update the link to the new address.", items: stale },
  ];
}
