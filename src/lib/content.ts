// Public content: the posts shipped with the code plus anything approved in the admin panel.
import { and, desc, eq } from "drizzle-orm";
import { db, businesses as businessRows, contentItems } from "@/db";
import type { Slug } from "@/config/businesses";
import { posts as builtIn, type Post } from "@/content/posts";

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

export async function allPosts(slug: Slug): Promise<Post[]> {
  const base = slug === "clothing" ? builtIn : [];
  try {
    const rows = await published(slug, "blog_post");
    const added = rows.map(({ item }) => ({
      slug: item.slug || `post-${item.id}`, topic: "News", title: item.title, excerpt: item.excerpt || item.body.replace(/^#+.*$/gm, "").trim().replace(/\s+/g, " ").slice(0, 150),
      minutes: Math.max(1, Math.round(item.body.split(/\s+/).length / 200)), body: toBlocks(item.body),
    }));
    return [...added.filter((p) => !base.some((x) => x.slug === p.slug)), ...base];
  } catch { return base; }
}

/** Approved copy for a product page, if any. */
export async function productCopy(slug: Slug, productId: string) {
  try { return (await published(slug, "product_page")).find((r) => r.item.slug === productId)?.item ?? null; }
  catch { return null; }
}
