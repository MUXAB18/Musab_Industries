// Content approved in the admin panel. The blog as a whole is put together in lib/seo/blog.ts.
import { and, desc, eq } from "drizzle-orm";
import { db, businesses as businessRows, contentItems } from "@/db";
import type { Slug } from "@/config/businesses";
import type { Post } from "@/content/posts";

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "post";

const published = (slug: Slug, kind: string) =>
  db.select({ item: contentItems }).from(contentItems).innerJoin(businessRows, eq(businessRows.id, contentItems.businessId))
    .where(and(eq(businessRows.slug, slug), eq(contentItems.kind, kind), eq(contentItems.status, "published")))
    .orderBy(desc(contentItems.publishedAt));

export function toBlocks(text: string): Post["body"] {
  const out: Post["body"] = [];
  let heading: string | undefined;
  for (const chunk of text.split(/\n\s*\n/)) {
    let c = chunk.trim();
    if (c.startsWith("#")) {
      const [first, ...rest] = c.split("\n");
      heading = first.replace(/^#+\s*/, ""); c = rest.join("\n").trim();
    }
    if (c) { out.push({ h: heading, p: c }); heading = undefined; }
  }
  return out;
}

/** Articles approved under Automation > Content. */
export async function approvedPosts(slug: Slug): Promise<Post[]> {
  return (await published(slug, "blog_post")).map(({ item }) => ({
    slug: item.slug || `post-${item.id}`, topic: "News", title: item.title, excerpt: item.excerpt || item.body.replace(/^#+.*$/gm, "").trim().replace(/\s+/g, " ").slice(0, 150),
    minutes: Math.max(1, Math.round(item.body.split(/\s+/).length / 200)), body: toBlocks(item.body),
  }));
}

/** Approved copy for every product page of a category. */
export async function productCopies(slug: Slug) {
  try { return new Map((await published(slug, "product_page")).reverse().map((r) => [r.item.slug, r.item])); }
  catch { return new Map<string | null, typeof contentItems.$inferSelect>(); }
}

/** Approved copy for a product page, if any. */
export async function productCopy(slug: Slug, productId: string) {
  try { return (await published(slug, "product_page")).find((r) => r.item.slug === productId)?.item ?? null; }
  catch { return null; }
}
