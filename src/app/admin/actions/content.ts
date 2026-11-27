"use server";
import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, contentItems, socialAccounts, socialPosts, businesses as businessRows } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { draftBlogPost, draftIdeas, draftProductCopy, draftSocialPost } from "@/lib/ai";
import { findClaims, claimError } from "@/lib/claims";
import { getVerifiedClaims, writeSetting } from "@/lib/settings";
import { slugify } from "@/lib/content";
import { stats } from "@/lib/stats";
import { publishDuePosts } from "@/lib/social";
import { businesses, isSlug } from "@/config/businesses";
import { errText } from "@/lib/log";
import { done, pkTime, str } from "./util";

const KINDS = ["social_post", "blog_post", "product_page"];
const PLATFORMS = ["facebook", "instagram", "linkedin", "gbp"];
const topPosts = async () => (await stats()).topPosts.map((p) => `${p.platform}: ${p.title}`);
const refresh = () => revalidatePath("/", "layout");

export async function generate(form: FormData) {
  await requireUser();
  const slug = str(form, "business"), kind = str(form, "kind"), platform = str(form, "platform"), topic = str(form, "topic"), productId = str(form, "product");
  if (!isSlug(slug) || !KINDS.includes(kind)) done("/admin/content", "Choose a business and a content type.", true);
  const product = businesses[slug].products.find((p) => p.id === productId);
  if (kind === "product_page" && !product) done("/admin/content", "Choose a product that belongs to that business.", true);
  if (kind !== "product_page" && topic.length < 3) done("/admin/content", "Describe the topic or search phrase.", true);
  if (kind === "social_post" && !PLATFORMS.includes(platform)) done("/admin/content", "Choose a platform.", true);
  let id: number;
  try {
    let d: { title: string; body: string; excerpt?: string };
    if (kind === "social_post") d = await draftSocialPost(slug, platform, topic, await topPosts());
    else if (kind === "blog_post") d = await draftBlogPost(slug, topic, str(form, "notes"));
    else d = await draftProductCopy(slug, product!, `${topic} ${str(form, "notes")}`);
    const [row] = await db.insert(contentItems).values({ businessId: await businessId(slug), kind, platform: kind === "social_post" ? platform : null, slug: kind === "product_page" ? product!.id : null, title: d.title, excerpt: d.excerpt ?? null, body: d.body, aiGenerated: true }).returning({ id: contentItems.id });
    id = row.id;
  } catch (e) { done("/admin/content", errText(e), true); }
  done(`/admin/content/${id}`, "Draft ready. Check every fact before approving.");
}

export async function createManual(form: FormData) {
  await requireUser();
  const slug = str(form, "business"), kind = str(form, "kind"), productId = str(form, "product");
  if (!isSlug(slug) || !KINDS.includes(kind)) done("/admin/content", "Choose a business and a content type.", true);
  if (kind === "product_page" && !businesses[slug].products.some((p) => p.id === productId)) done("/admin/content", "Choose a product that belongs to that business.", true);
  const title = str(form, "title"), body = str(form, "body");
  if (!title || !body) done("/admin/content", "Title and text are both required.", true);
  const [row] = await db.insert(contentItems).values({ businessId: await businessId(slug), kind, platform: kind === "social_post" ? str(form, "platform") : null, slug: kind === "product_page" ? productId : null, title, body, aiGenerated: false }).returning({ id: contentItems.id });
  done(`/admin/content/${row.id}`, "Saved as a draft.");
}

export async function ideas(form: FormData) {
  await requireUser();
  const slug = str(form, "business");
  if (!isSlug(slug)) done("/admin/content", "Choose a business.", true);
  try { await writeSetting(`ideas:${slug}`, { text: (await draftIdeas(slug, await topPosts())).ideas }); }
  catch (e) { done("/admin/content", errText(e), true); }
  done("/admin/content", "New ideas added below.");
}

const dropUnsent = (itemId: number) => db.delete(socialPosts).where(and(eq(socialPosts.contentItemId, itemId), ne(socialPosts.status, "published")));

/** Save, approve or reject. Any text change sends the item back to draft. */
export async function reviewContent(form: FormData) {
  await requireUser();
  const id = Number(form.get("id")), intent = str(form, "intent"), back = `/admin/content/${id}`;
  const [item] = await db.select().from(contentItems).where(eq(contentItems.id, id));
  if (!item) done("/admin/content", "That item no longer exists.", true);
  const next = { title: str(form, "title"), body: String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim(), excerpt: str(form, "excerpt") || null, mediaUrl: str(form, "mediaUrl") || null };
  if (!next.title || !next.body) done(back, "Title and text are both required.", true);
  if (next.mediaUrl && !/^https:\/\/\S+$/.test(next.mediaUrl)) done(back, "The image address must start with https://", true);
  const changed = next.title !== item.title || next.body !== item.body || next.excerpt !== item.excerpt || next.mediaUrl !== item.mediaUrl;

  if (intent === "reject") {
    await dropUnsent(id);
    await db.update(contentItems).set({ ...next, status: "rejected", approvedAt: null, scheduledAt: null }).where(eq(contentItems.id, id));
    refresh(); done(back, "Rejected. It will not be published.");
  }
  if (intent === "save") {
    if (!changed) done(back, "Nothing changed.");
    await dropUnsent(id);
    await db.update(contentItems).set({ ...next, status: "draft", approvedAt: null, scheduledAt: null, publishedAt: null }).where(eq(contentItems.id, id));
    refresh(); done(back, item.status === "draft" ? "Draft saved." : "Saved. It is a draft again and needs a new approval.");
  }
  if (intent !== "approve") done(back, "Unknown action.", true);
  const claims = findClaims(`${next.title}\n${next.excerpt ?? ""}\n${next.body}`, await getVerifiedClaims());
  if (claims.length) done(back, claimError(claims), true);
  if (changed) await dropUnsent(id);
  const now = new Date(), when = pkTime(str(form, "publishAt"));
  if (item.kind === "social_post") {
    await db.update(contentItems).set({ ...next, status: "approved", approvedAt: now }).where(eq(contentItems.id, id));
    refresh(); done(back, "Approved. Now choose accounts and a time to schedule it.");
  }
  const later = !!when && when > now;
  const slug = item.kind === "blog_post" ? item.slug || `${slugify(next.title)}-${id}` : item.slug;
  await db.update(contentItems).set({ ...next, slug, approvedAt: now, status: later ? "scheduled" : "published", scheduledAt: later ? when : null, publishedAt: later ? null : now }).where(eq(contentItems.id, id));
  refresh(); done(back, later ? "Approved and scheduled." : "Approved and published on the website.");
}

export async function schedulePost(form: FormData) {
  await requireUser();
  const id = Number(form.get("id")), back = `/admin/content/${id}`;
  const [row] = await db.select({ item: contentItems, slug: businessRows.slug }).from(contentItems).innerJoin(businessRows, eq(businessRows.id, contentItems.businessId)).where(eq(contentItems.id, id));
  if (!row?.item.approvedAt || !["approved", "scheduled", "published"].includes(row.item.status)) done(back, "Approve the post before scheduling it.", true);
  const ids = form.getAll("account").map(Number).filter(Boolean);
  if (!ids.length) done(back, "Choose at least one account.", true);
  const when = pkTime(str(form, "when")) ?? new Date();
  const accounts = await db.select().from(socialAccounts).where(inArray(socialAccounts.id, ids));
  // LinkedIn is one group page, so any business may post to it.
  const ok = accounts.filter((a) => a.businessId === row.item.businessId || a.platform === "linkedin");
  for (const a of ok) {
    await db.insert(socialPosts).values({ contentItemId: id, socialAccountId: a.id, scheduledAt: when })
      .onConflictDoUpdate({ target: [socialPosts.contentItemId, socialPosts.socialAccountId], set: { scheduledAt: when, status: "scheduled", error: null }, setWhere: inArray(socialPosts.status, ["scheduled", "failed", "ready_to_copy"]) });
  }
  if (row.item.status !== "published") await db.update(contentItems).set({ status: "scheduled", scheduledAt: when }).where(eq(contentItems.id, id));
  if (when <= new Date()) await publishDuePosts();
  refresh(); done(back, `Scheduled on ${ok.length} account(s).`);
}
