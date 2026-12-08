// Blog posts. Posts made in the SEO panel sit in front of the ones shipped with the code and approved under Automation > Content.
import { and, desc, eq, sql } from "drizzle-orm";
import { db, blogPosts, businesses as businessRows, contentItems, settings, seoRedirects } from "@/db";
import { shippedPosts, type Post } from "@/content/posts";
import { SLUGS, isSlug, to, type Slug } from "@/config/businesses";
import { businessId } from "@/lib/leads";
import { writeSetting } from "@/lib/settings";
import { slugify, toBlocks, approvedPosts } from "@/lib/content";
import { block, line, list, rec, webUrl, cleanBlock, type SchemaBlock } from "./types";
import { escape, plain, sanitize } from "./html";
import { addRedirect, logActivity } from "./store";

export type BlogData = {
  topic: string; tags: string[]; author: string; authorBio: string; cover: string; coverAlt: string; featured: boolean;
  metaTitle: string; metaDescription: string; focus: string; canonical: string; noindex: boolean; shareImage: string; schema: SchemaBlock[];
};
export function cleanBlogData(v: unknown): BlogData {
  const d = rec(v);
  return {
    topic: line(d.topic, 60), tags: line(d.tags && Array.isArray(d.tags) ? d.tags.join(",") : d.tags, 400).split(",").map((t) => t.trim()).filter(Boolean).slice(0, 15),
    author: line(d.author, 100), authorBio: block(d.authorBio, 600), cover: webUrl(d.cover), coverAlt: line(d.coverAlt, 200), featured: !!d.featured,
    metaTitle: line(d.metaTitle, 200), metaDescription: line(d.metaDescription, 400), focus: line(d.focus, 100), canonical: webUrl(d.canonical), noindex: !!d.noindex,
    shareImage: webUrl(d.shareImage), schema: list(d.schema, cleanBlock, 10),
  };
}
export const words = (html: string) => plain(html).split(" ").filter(Boolean).length;
export const readMinutes = (html: string) => Math.max(1, Math.round(words(html) / 200));
export const isLive = (r: { status: string; publishAt: Date | null }, now = new Date()) => r.status === "published" || (r.status === "scheduled" && !!r.publishAt && r.publishAt <= now);

export const listBlog = () => db.select({ post: blogPosts, slug: businessRows.slug }).from(blogPosts).innerJoin(businessRows, eq(businessRows.id, blogPosts.businessId)).orderBy(desc(blogPosts.updatedAt));
const imported = async () => (await db.select({ k: settings.key }).from(settings).where(eq(settings.key, "seo:blog-imported"))).length > 0;

export type SitePost = Post & { html?: string; data?: BlogData; updatedAt?: Date; publishedAt?: Date | null };

/** Everything a category's blog shows, newest first, featured posts on top. Falls back to the shipped posts. */
export async function sitePosts(slug: Slug): Promise<SitePost[]> {
  const shipped = shippedPosts(slug);
  try {
    const [rows, approved, done] = await Promise.all([
      db.select({ post: blogPosts }).from(blogPosts).innerJoin(businessRows, eq(businessRows.id, blogPosts.businessId)).where(eq(businessRows.slug, slug))
        .orderBy(sql`coalesce(${blogPosts.publishAt}, ${blogPosts.createdAt}) desc`),
      approvedPosts(slug), imported(),
    ]);
    const own: SitePost[] = rows.map((r) => r.post).filter((p) => isLive(p)).map((p) => {
      const data = cleanBlogData(p.data);
      return { slug: p.slug, topic: data.topic || "News", title: p.title, excerpt: p.excerpt || plain(p.body).slice(0, 150), minutes: readMinutes(p.body), body: [], html: sanitize(p.body), data, updatedAt: p.updatedAt, publishedAt: p.publishAt };
    }).sort((a, b) => Number(b.data!.featured) - Number(a.data!.featured));
    // A post in the panel, live or not, stands in for any older one at the same address.
    const taken = new Set(rows.map((r) => r.post.slug));
    // Once a site's guides are copied into the panel, the panel owns them. A site that has none there yet still shows the shipped ones.
    const owned = done && (slug === "clothing" || rows.length > 0);
    const older = [...approved.filter((p) => !owned || !shipped.some((x) => x.slug === p.slug)), ...(owned ? [] : shipped.filter((x) => !approved.some((a) => a.slug === x.slug)))];
    return [...own, ...older.filter((p) => !taken.has(p.slug))];
  } catch { return shipped; }
}

/** Copies the posts shipped with the code, and those approved under Automation > Content, into the panel so they can be edited. */
export async function importPosts(actor: string) {
  let made = 0;
  for (const slug of SLUGS) {
    const bId = await businessId(slug);
    const approved = await db.select().from(contentItems).where(and(eq(contentItems.businessId, bId), eq(contentItems.kind, "blog_post"), eq(contentItems.status, "published")));
    const fromAdmin = approved.map((i) => ({ slug: i.slug || `post-${i.id}`, topic: "News", title: i.title, excerpt: i.excerpt ?? "", body: toBlocks(i.body), at: i.publishedAt ?? i.createdAt, item: i.id }));
    const shipped = shippedPosts(slug).filter((p) => !fromAdmin.some((a) => a.slug === p.slug)).map((p) => ({ ...p, at: new Date(), item: 0 }));
    for (const p of [...fromAdmin, ...shipped]) {
      const body = p.body.map((b) => `${b.h ? `<h2>${escape(b.h)}</h2>` : ""}<p>${escape(b.p)}</p>`).join("");
      const rows = await db.insert(blogPosts).values({ businessId: bId, slug: p.slug, status: "published", publishAt: p.at, title: p.title, excerpt: p.excerpt, body, data: cleanBlogData({ topic: p.topic }) })
        .onConflictDoNothing().returning({ id: blogPosts.id });
      made += rows.length;
      // The panel owns it from now on, so deleting it there really removes it from the website.
      if (p.item) await db.update(contentItems).set({ status: "archived" }).where(eq(contentItems.id, p.item));
    }
  }
  await writeSetting("seo:blog-imported", { at: new Date().toISOString() });
  await logActivity(actor, `Imported ${made} blog post(s)`);
  return made;
}

export type PostInput = { id: number | null; business: string; title: string; slug: string; excerpt: string; body: string; status: string; publishAt: Date | null; data: unknown };

export async function savePost(input: PostInput, actor: string) {
  if (!isSlug(input.business)) throw new Error("Choose a category.");
  const title = line(input.title, 200), body = sanitize(block(input.body, 200_000)), slug = slugify(input.slug || title);
  if (!title) throw new Error("Give the post a title.");
  const status = ["draft", "published", "scheduled"].includes(input.status) ? input.status : "draft";
  if (status !== "draft" && !plain(body)) throw new Error("Write the post before publishing it.");
  if (status === "scheduled" && !(input.publishAt && input.publishAt > new Date())) throw new Error("Choose a publishing time in the future.");
  const bId = await businessId(input.business);
  const [old] = input.id ? await db.select({ post: blogPosts, slug: businessRows.slug }).from(blogPosts).innerJoin(businessRows, eq(businessRows.id, blogPosts.businessId)).where(eq(blogPosts.id, input.id)) : [];
  if (input.id && !old) throw new Error("That post no longer exists.");
  const [clash] = await db.select({ id: blogPosts.id }).from(blogPosts).where(and(eq(blogPosts.businessId, bId), eq(blogPosts.slug, slug)));
  if (clash && clash.id !== input.id) throw new Error(`Another post in this category already uses the address “${slug}”.`);
  const publishAt = status === "scheduled" ? input.publishAt : status === "published" ? (old && isLive(old.post) ? old.post.publishAt ?? new Date() : new Date()) : old?.post.publishAt ?? null;
  const values = { businessId: bId, slug, status, publishAt, title, excerpt: line(input.data && input.excerpt, 400), body, data: cleanBlogData(input.data), updatedAt: new Date() };
  let id: number;
  if (old) { await db.update(blogPosts).set(values).where(eq(blogPosts.id, old.post.id)); id = old.post.id; }
  else id = (await db.insert(blogPosts).values(values).returning({ id: blogPosts.id }))[0].id;
  let moved = "";
  // A live post that moves leaves a permanent redirect behind, so old links keep working.
  if (old && isLive(old.post) && (old.post.slug !== slug || old.slug !== input.business) && isSlug(old.slug)) {
    const from = `${to(old.slug)}/blog/${old.post.slug}`, next = `${to(input.business)}/blog/${slug}`;
    // The new address must not itself be redirected away.
    await db.delete(seoRedirects).where(eq(seoRedirects.source, next));
    await db.update(seoRedirects).set({ target: next }).where(eq(seoRedirects.target, from));
    await addRedirect({ source: from, target: next, code: 301, note: "Blog post address changed" }, actor);
    moved = ` The old address now redirects to ${next}.`;
  }
  await logActivity(actor, `Blog post “${title}” saved as ${status}`);
  return { id, message: `Saved as ${status}.${moved}` };
}
export async function setPostStatus(id: number, publish: boolean, actor: string) {
  const [p] = await db.select().from(blogPosts).where(eq(blogPosts.id, id));
  if (!p) throw new Error("That post no longer exists.");
  if (publish && !plain(p.body)) throw new Error("Write the post before publishing it.");
  await db.update(blogPosts).set({ status: publish ? "published" : "draft", publishAt: publish ? new Date() : p.publishAt, updatedAt: new Date() }).where(eq(blogPosts.id, id));
  await logActivity(actor, `Blog post “${p.title}” ${publish ? "published" : "unpublished"}`);
}
export async function deletePost(id: number, actor: string) {
  const [p] = await db.delete(blogPosts).where(eq(blogPosts.id, id)).returning({ title: blogPosts.title });
  if (!p) throw new Error("That post no longer exists.");
  await logActivity(actor, `Blog post “${p.title}” deleted`);
}
