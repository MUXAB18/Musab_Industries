"use server";
import { eq } from "drizzle-orm";
import { db, seoKeywords, seoRankings } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { syncSearchConsole } from "@/lib/gsc";
import { isSlug } from "@/config/businesses";
import { done, num, str } from "./util";

export async function addKeyword(form: FormData) {
  await requireUser();
  const slug = str(form, "business"), keyword = str(form, "keyword").toLowerCase();
  if (!isSlug(slug) || keyword.length < 3) done("/admin/seo", "Choose a business and enter a keyword.", true);
  await db.insert(seoKeywords).values({ businessId: await businessId(slug), keyword, targetUrl: str(form, "targetUrl") || null }).onConflictDoNothing();
  done("/admin/seo", "Keyword added.");
}
export async function removeKeyword(form: FormData) {
  await requireUser();
  await db.delete(seoKeywords).where(eq(seoKeywords.id, Number(form.get("id"))));
  done("/admin/seo", "Keyword removed.");
}
export async function addRanking(form: FormData) {
  await requireUser();
  const keywordId = Number(form.get("id")), position = num(form, "position"), date = str(form, "date") || new Date().toISOString().slice(0, 10);
  if (!keywordId || position == null || position < 1) done("/admin/seo", "Choose a keyword and enter its position.", true);
  const v = { position: position.toString() };
  await db.insert(seoRankings).values({ keywordId, date, ...v }).onConflictDoUpdate({ target: [seoRankings.keywordId, seoRankings.date], set: v });
  done("/admin/seo", "Position recorded.");
}
export async function syncNow() {
  await requireUser();
  const r = await syncSearchConsole();
  done("/admin/seo", r.message, !r.ok);
}
