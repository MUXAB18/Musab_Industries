"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, contentItems } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { draftBlogPost, draftIdeas, draftProductCopy, draftSocialPost } from "@/lib/ai";
import { findClaims, claimError } from "@/lib/claims";
import { getVerifiedClaims, writeSetting } from "@/lib/settings";
import { slugify } from "@/lib/content";
import { stats } from "@/lib/stats";
import { isSlug } from "@/config/businesses";
import { getProducts } from "@/lib/catalog";
import { errText } from "@/lib/log";
import { done, pkTime, str } from "./util";

const KINDS = ["social_post", "blog_post", "product_page"];
const PLATFORMS = ["facebook", "instagram", "linkedin", "gbp"];
const topPosts = async () => (await stats()).topPosts.map((p) => `${p.platform}: ${p.title}`);
const refresh = () => revalidatePath("/", "layout");

export async function generate(form: FormData) {
  await requireUser();
  const slug = str(form, "business"), kind = str(form, "kind"), platform = str(form, "platform"), topic = str(form, "topic"), productId = str(form, "product");
  if (!isSlug(slug) || !KINDS.includes(kind)) done("/automation/content", "Choose a category and a content type.", true);
  const product = (await getProducts(slug)).find((p) => p.id === productId);
  if (kind === "product_page" && !product) done("/automation/content", "Choose a product from that category.", true);
  if (kind !== "product_page" && topic.length < 3) done("/automation/content", "Describe the topic or search phrase.", true);
  if (kind === "social_post" && !PLATFORMS.includes(platform)) done("/automation/content", "Choose a platform.", true);
  let id: number;
  try {
    let d: { title: string; body: string; excerpt?: string };
    if (kind === "social_post") d = await draftSocialPost(slug, platform, topic, await topPosts());
    else if (kind === "blog_post") d = await draftBlogPost(slug, topic, str(form, "notes"));
    else d = await draftProductCopy(slug, product!, `${topic} ${str(form, "notes")}`);
    const [row] = await db.insert(contentItems).values({ businessId: await businessId(slug), kind, platform: kind === "social_post" ? platform : null, slug: kind === "product_page" ? product!.id : null, title: d.title, excerpt: d.excerpt ?? null, body: d.body, aiGenerated: true }).returning({ id: contentItems.id });
    id = row.id;
  } catch (e) { done("/automation/content", errText(e), true); }
  done(kind === "social_post" ? `/automation/posts/${id}` : `/automation/content/${id}`, "Draft ready. Check every fact before approving.");
}

export async function createManual(form: FormData) {
  await requireUser();
  const slug = str(form, "business"), kind = str(form, "kind"), productId = str(form, "product");
  if (!isSlug(slug) || !KINDS.includes(kind)) done("/automation/content", "Choose a category and a content type.", true);
  if (kind === "product_page" && !(await getProducts(slug)).some((p) => p.id === productId)) done("/automation/content", "Choose a product from that category.", true);
  const title = str(form, "title"), body = str(form, "body");
  if (!title || !body) done("/automation/content", "Title and text are both required.", true);
  const [row] = await db.insert(contentItems).values({ businessId: await businessId(slug), kind, platform: kind === "social_post" ? str(form, "platform") : null, slug: kind === "product_page" ? productId : null, title, body, aiGenerated: false }).returning({ id: contentItems.id });
  done(kind === "social_post" ? `/automation/posts/${row.id}` : `/automation/content/${row.id}`, "Saved as a draft.");
}

export async function ideas(form: FormData) {
  await requireUser();
  const slug = str(form, "business");
  if (!isSlug(slug)) done("/automation/content", "Choose a category.", true);
  try { await writeSetting(`ideas:${slug}`, { text: (await draftIdeas(slug, await topPosts())).ideas }); }
  catch (e) { done("/automation/content", errText(e), true); }
  done("/automation/content", "New ideas added below.");
}

/** Save, approve or reject. Any text change sends the item back to draft. */
export async function reviewContent(form: FormData) {
  await requireUser();
  const id = Number(form.get("id")), intent = str(form, "intent"), back = `/automation/content/${id}`;
  const [item] = await db.select().from(contentItems).where(eq(contentItems.id, id));
  if (!item) done("/automation/content", "That item no longer exists.", true);
  // Social posts have their own approval rules under /automation.
  if (item.kind === "social_post") redirect(`/automation/posts/${id}`);
  const next = { title: str(form, "title"), body: String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim(), excerpt: str(form, "excerpt") || null };
  if (!next.title || !next.body) done(back, "Title and text are both required.", true);
  const changed = next.title !== item.title || next.body !== item.body || next.excerpt !== item.excerpt;

  if (intent === "reject") {
    await db.update(contentItems).set({ ...next, status: "rejected", approvedAt: null, scheduledAt: null }).where(eq(contentItems.id, id));
    refresh(); done(back, "Rejected. It will not be published.");
  }
  if (intent === "save") {
    if (!changed) done(back, "Nothing changed.");
    await db.update(contentItems).set({ ...next, status: "draft", approvedAt: null, scheduledAt: null, publishedAt: null }).where(eq(contentItems.id, id));
    refresh(); done(back, item.status === "draft" ? "Draft saved." : "Saved. It is a draft again and needs a new approval.");
  }
  if (intent !== "approve") done(back, "Unknown action.", true);
  const claims = findClaims(`${next.title}\n${next.excerpt ?? ""}\n${next.body}`, await getVerifiedClaims());
  if (claims.length) done(back, claimError(claims), true);
  const now = new Date(), when = pkTime(str(form, "publishAt"));
  const later = !!when && when > now;
  const slug = item.kind === "blog_post" ? item.slug || `${slugify(next.title)}-${id}` : item.slug;
  await db.update(contentItems).set({ ...next, slug, approvedAt: now, status: later ? "scheduled" : "published", scheduledAt: later ? when : null, publishedAt: later ? null : now }).where(eq(contentItems.id, id));
  refresh(); done(back, later ? "Approved and scheduled." : "Approved and published on the website.");
}
