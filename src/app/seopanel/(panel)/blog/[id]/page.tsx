import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, blogPosts, businesses as businessRows } from "@/db";
import { requireSeo } from "@/lib/seo/auth";
import { cleanBlogData } from "@/lib/seo/blog";
import { CATEGORIES } from "@/lib/categories";
import { siteUrl } from "@/config/businesses";
import { pkInput } from "@/lib/social-time";
import BlogEditor from "@/components/seopanel/BlogEditor";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";
import { deleteFromEditor } from "../../../actions/blog";

export default async function EditPost({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  await requireSeo();
  const raw = (await params).id, isNew = raw === "new", id = Number(raw);
  if (!isNew && (!Number.isInteger(id) || id < 1)) notFound();
  const [row] = isNew ? [] : await db.select({ post: blogPosts, slug: businessRows.slug }).from(blogPosts).innerJoin(businessRows, eq(businessRows.id, blogPosts.businessId)).where(eq(blogPosts.id, id));
  if (!isNew && !row) notFound();
  const p = row?.post;
  return (
    <>
      <Link href="/seopanel/blog" className="a-muted">← All posts</Link>
      <Title>{p ? p.title : "New post"}</Title>
      <Flash q={await searchParams} />
      <BlogEditor key={p?.id ?? "new"} categories={CATEGORIES.map((c) => ({ ...c, url: siteUrl(c.slug) }))} initial={{
        id: p?.id ?? null, business: row?.slug ?? "clothing", title: p?.title ?? "", slug: p?.slug ?? "", excerpt: p?.excerpt ?? "", body: p?.body ?? "", status: p?.status ?? "draft",
        publishAt: p?.status === "scheduled" && p.publishAt ? pkInput(p.publishAt) : "", data: cleanBlogData(p?.data),
      }} />
      {p && <details className="a-card"><summary>Delete this post</summary><form action={deleteFromEditor}><input type="hidden" name="id" value={p.id} /><Submit className="a-btn danger" confirm={`Delete “${p.title}” for good?`}>Delete post</Submit></form></details>}
    </>
  );
}
