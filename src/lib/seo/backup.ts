// A copy of everything the SEO panel stores, except picture files.
import { eq, sql } from "drizzle-orm";
import { db, blogPosts, businesses as businessRows, seoPages, seoRedirects } from "@/db";
import { isSlug } from "@/config/businesses";
import { businessId } from "@/lib/leads";
import { slugify } from "@/lib/content";
import { writeSetting } from "@/lib/settings";
import { cleanBlogData } from "./blog";
import { getContent, getEdits, getGlobal, getLayouts, getLlms, getRobots, getTags, cleanRedirect, savePageSeo, logActivity } from "./store";
import { cleanContent, cleanEdit, cleanGlobal, cleanRobots, cleanTags } from "./site-types";
import { cleanFooter, cleanHeader, defaultFooter, defaultHeader } from "./layout";
import { sanitize } from "./html";
import { block, line, rec } from "./types";

export async function exportAll() {
  const [pages, redirects, edits, content, layout, global, tags, robots, llms, posts] = await Promise.all([
    db.select().from(seoPages), db.select().from(seoRedirects), getEdits(), getContent(), getLayouts(), getGlobal(), getTags(), getRobots(), getLlms(),
    db.select({ p: blogPosts, category: businessRows.slug }).from(blogPosts).innerJoin(businessRows, eq(businessRows.id, blogPosts.businessId)),
  ]);
  return {
    format: "musab-seo", version: 1, exportedAt: new Date().toISOString(),
    pages: Object.fromEntries(pages.map((p) => [p.path, p.data])),
    redirects: redirects.map(({ source, target, code, note, enabled }) => ({ source, target, code, note, enabled })),
    edits, content, layout, global, tags, robots, llms,
    posts: posts.map(({ p, category }) => ({ category, slug: p.slug, status: p.status, publishAt: p.publishAt, title: p.title, excerpt: p.excerpt, body: p.body, data: p.data })),
  };
}

/** Adds the file's contents, replacing what has the same address. Every value is cleaned as if it had been typed. */
export async function importAll(text: string, actor: string) {
  let file: Record<string, unknown>;
  try { file = rec(JSON.parse(text)); } catch { throw new Error("That is not a JSON file."); }
  if (file.format !== "musab-seo" || file.version !== 1) throw new Error("That file was not made by this panel's backup.");
  const array = (v: unknown) => (Array.isArray(v) ? v.slice(0, 2000) : []);
  // Checked first, so a bad entry stops the import before anything is written.
  const redirects = array(file.redirects).map((x, i) => {
    const r = rec(x);
    try { return { ...cleanRedirect({ source: line(r.source, 600), target: line(r.target, 600), code: Number(r.code), note: line(r.note) }), enabled: r.enabled !== false }; }
    catch (e) { throw new Error(`Redirect ${i + 1}: ${e instanceof Error ? e.message : e}`); }
  });
  const posts = array(file.posts).map((x, i) => {
    const p = rec(x), category = line(p.category, 20), title = line(p.title, 200), slug = slugify(line(p.slug, 100) || title);
    if (!isSlug(category) || !title) throw new Error(`Blog post ${i + 1} has no category or title.`);
    const at = new Date(String(p.publishAt ?? ""));
    return { category, slug, title, excerpt: line(p.excerpt, 400), body: sanitize(block(p.body, 200_000)), status: ["published", "scheduled"].includes(String(p.status)) ? String(p.status) : "draft", publishAt: Number.isNaN(+at) ? null : at, data: cleanBlogData(p.data) };
  });
  const pages = Object.entries(rec(file.pages)).filter(([k]) => /^\/[^\s]{0,299}$/.test(k)).slice(0, 2000);

  for (const [path, data] of pages) await savePageSeo(path, data, actor, "Imported from backup");
  for (const r of redirects) await db.insert(seoRedirects).values(r).onConflictDoUpdate({ target: seoRedirects.source, set: r });
  for (const { category, ...p } of posts) {
    const bId = await businessId(category);
    await db.insert(blogPosts).values({ ...p, businessId: bId }).onConflictDoUpdate({ target: [blogPosts.businessId, blogPosts.slug], set: { ...p, updatedAt: sql`now()` } });
  }
  if (posts.length) await writeSetting("seo:blog-imported", { at: new Date().toISOString() });
  if (Array.isArray(file.edits)) await writeSetting("seo:edits", { list: array(file.edits).map(cleanEdit).filter(Boolean) });
  if (file.content) await writeSetting("seo:content", Object.fromEntries(Object.entries(rec(file.content)).map(([k, v]) => [k, cleanContent(v)])));
  if (file.layout) await writeSetting("seo:layout", Object.fromEntries(Object.entries(rec(file.layout)).filter(([k]) => isSlug(k)).map(([k, v]) => {
    const x = rec(v), s = k as "clothing";
    return [k, { ...(x.header ? { header: cleanHeader(x.header, defaultHeader(s)) } : {}), ...(x.footer ? { footer: cleanFooter(x.footer, defaultFooter(s)) } : {}) }];
  })));
  if (file.global) await writeSetting("seo:global", cleanGlobal(file.global));
  if (file.tags) await writeSetting("seo:tags", cleanTags(file.tags));
  if (file.robots) await writeSetting("seo:robots", cleanRobots(file.robots));
  if (typeof file.llms === "string") await writeSetting("seo:llms", { text: block(file.llms, 40_000) });
  const summary = `${pages.length} page(s), ${redirects.length} redirect(s), ${posts.length} blog post(s) and the settings`;
  await logActivity(actor, `Backup imported: ${summary}`);
  return summary;
}
