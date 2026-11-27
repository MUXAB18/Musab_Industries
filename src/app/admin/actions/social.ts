"use server";
import { eq, and, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, socialAccounts, socialPosts, contentItems, postMetrics } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { encrypt } from "@/lib/crypto";
import { publishDuePosts } from "@/lib/social";
import { isSlug } from "@/config/businesses";
import { errText } from "@/lib/log";
import { done, num, pkTime, str } from "./util";

const BACK = "/admin/social";
const PLATFORMS = ["facebook", "instagram", "linkedin", "gbp"];

export async function saveAccount(form: FormData) {
  await requireUser("owner");
  const id = Number(form.get("id")) || 0, token = str(form, "token"), status = str(form, "status") || "active";
  const name = str(form, "accountName");
  if (!name) done(BACK, "Give the account a name.", true);
  let secret: string | undefined;
  try { secret = token ? encrypt(token) : undefined; } catch (e) { done(BACK, errText(e), true); }
  const values = { accountName: name, externalId: str(form, "externalId") || null, expiresAt: pkTime(str(form, "expiresAt") ? `${str(form, "expiresAt")}T00:00` : ""), ...(secret ? { accessTokenEncrypted: secret } : {}) };
  if (id) await db.update(socialAccounts).set({ ...values, status: secret ? "active" : status }).where(eq(socialAccounts.id, id));
  else {
    const slug = str(form, "business"), platform = str(form, "platform");
    if (!isSlug(slug) || !PLATFORMS.includes(platform)) done(BACK, "Choose a business and platform.", true);
    await db.insert(socialAccounts).values({ ...values, businessId: await businessId(slug), platform });
  }
  revalidatePath("/admin", "layout");
  done(BACK, "Account saved. Tokens are stored encrypted.");
}
export async function removeAccount(form: FormData) {
  await requireUser("owner");
  const id = Number(form.get("id"));
  const [used] = await db.select({ id: socialPosts.id }).from(socialPosts).where(and(eq(socialPosts.socialAccountId, id), eq(socialPosts.status, "published"))).limit(1);
  if (used) await db.update(socialAccounts).set({ status: "disabled", accessTokenEncrypted: null }).where(eq(socialAccounts.id, id));
  else await db.delete(socialAccounts).where(eq(socialAccounts.id, id));
  done(BACK, used ? "Account disabled and token removed. Its post history is kept." : "Account removed.");
}

export async function postAction(form: FormData) {
  await requireUser();
  const id = Number(form.get("id")), intent = str(form, "intent");
  if (intent === "published") {
    const [p] = await db.update(socialPosts).set({ status: "published", publishedAt: new Date(), externalPostId: str(form, "externalId") || null, error: null }).where(and(eq(socialPosts.id, id), inArray(socialPosts.status, ["ready_to_copy", "failed"]))).returning();
    if (p) await db.update(contentItems).set({ status: "published", publishedAt: new Date() }).where(eq(contentItems.id, p.contentItemId));
    done(BACK, "Marked as published.");
  }
  if (intent === "retry") {
    await db.update(socialPosts).set({ status: "scheduled", scheduledAt: new Date(), error: null }).where(and(eq(socialPosts.id, id), inArray(socialPosts.status, ["failed", "ready_to_copy"])));
    await publishDuePosts();
    done(BACK, "Tried again. See the status below.");
  }
  if (intent === "cancel") {
    await db.delete(socialPosts).where(and(eq(socialPosts.id, id), inArray(socialPosts.status, ["scheduled", "failed", "ready_to_copy"])));
    done(BACK, "Removed from the schedule.");
  }
  done(BACK, "Unknown action.", true);
}

export async function saveMetrics(form: FormData) {
  await requireUser();
  const values = { impressions: num(form, "impressions"), clicks: num(form, "clicks"), likes: num(form, "likes"), comments: num(form, "comments"), shares: num(form, "shares") };
  if (Object.values(values).every((v) => v == null)) done(BACK, "Enter at least one number.", true);
  await db.insert(postMetrics).values({ socialPostId: Number(form.get("id")), ...values });
  done(BACK, "Results saved.");
}
