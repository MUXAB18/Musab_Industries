import { and, eq, inArray, like, sql } from "drizzle-orm";
import { db, businesses as businessRows, leads, interactions, orders, followupJobs } from "@/db";
import { businesses, type Slug } from "@/config/businesses";
import { getFacts, getScoring } from "./settings";
import { scoreLead, sourceFrom } from "./scoring";
import { sendEmail } from "./email";
import { render, defaultTemplates, FOLLOWUP_DAYS } from "./templates";
import type { QuoteInput } from "./forms";

export const STATUSES = ["new", "contacted", "sample_sent", "quote_sent", "negotiation", "won", "lost", "stale"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABELS: Record<Status, string> = { new: "New", contacted: "Contacted", sample_sent: "Sample sent", quote_sent: "Quote sent", negotiation: "Negotiation", won: "Won", lost: "Lost", stale: "Stale" };
export type Lead = typeof leads.$inferSelect;

export async function businessId(slug: Slug) {
  const [row] = await db.select({ id: businessRows.id }).from(businessRows).where(eq(businessRows.slug, slug));
  if (row) return row.id;
  const [made] = await db.insert(businessRows).values({ slug, name: businesses[slug].name, domain: businesses[slug].domain || null })
    .onConflictDoUpdate({ target: businessRows.slug, set: { name: businesses[slug].name } }).returning({ id: businessRows.id });
  return made.id;
}

export const addNote = (leadId: number, channel: string, direction: "in" | "out" | "internal", subject: string, body = "", nextFollowUp: Date | null = null) =>
  db.insert(interactions).values({ leadId, channel, direction, subject, body, nextFollowUp });

/** Cancels every follow-up email that has not been sent yet. */
export async function cancelFollowups(leadId: number, why: string) {
  const rows = await db.update(followupJobs).set({ status: "cancelled", lastError: why })
    .where(and(eq(followupJobs.leadId, leadId), eq(followupJobs.status, "pending"), like(followupJobs.templateKey, "followup\\_%"))).returning({ id: followupJobs.id });
  if (rows.length) await addNote(leadId, "system", "internal", `${rows.length} follow-up(s) cancelled`, why);
  return rows.length;
}

export type LeadInput = Partial<Omit<QuoteInput, "business" | "name" | "email" | "details">> &
  Pick<QuoteInput, "business" | "name" | "email" | "details"> & { source?: string; origin?: string };

/** Save, score, log and queue everything for a new lead. Sending happens in the job runner. */
export async function createLead(input: LeadInput, files?: { dir: string; names: string[] }) {
  const slug = input.business;
  const [rules, facts, bId] = await Promise.all([getScoring(), getFacts(slug), businessId(slug)]);
  const utm = parseUtm(input.utm);
  const s = scoreLead({ email: input.email, quantity: input.quantity, companyWebsite: input.companyWebsite, targetPrice: input.targetPrice, country: input.country, message: input.details }, rules, facts);

  return db.transaction(async (tx) => {
    const [lead] = await tx.insert(leads).values({
      businessId: bId, company: input.company || null, contactName: input.name, email: input.email, phone: input.phone || null,
      country: input.country || null, companyWebsite: input.companyWebsite || null, productInterest: input.category || null, quantity: input.quantity ?? null,
      targetPrice: input.targetPrice?.toString() ?? null, message: input.details, source: input.source ?? sourceFrom(utm, input.referrer), utm,
      files: files ?? null, score: s.score, scoreReasons: s.reasons, isHot: s.isHot, freeEmail: s.freeEmail,
    }).returning();
    await tx.insert(interactions).values({ leadId: lead.id, channel: "system", direction: "in", subject: input.origin ?? "Quote request received", body: input.details });
    await tx.insert(interactions).values({ leadId: lead.id, channel: "system", direction: "internal", subject: `Scored ${s.score}${s.isHot ? " (hot)" : ""}`, body: s.reasons.join("\n") });
    const [blocked] = await tx.select({ id: leads.id }).from(leads).where(and(eq(leads.email, lead.email), sql`${leads.unsubscribedAt} is not null`, sql`${leads.email} <> ''`)).limit(1);
    const now = Date.now();
    const jobs = [
      ...(lead.email ? [{ leadId: lead.id, templateKey: "auto_reply", runAt: new Date(now) }] : []),
      ...(s.isHot ? [{ leadId: lead.id, templateKey: "hot_alert", runAt: new Date(now) }] : []),
      ...(blocked || !lead.email ? [] : FOLLOWUP_DAYS.map((d) => ({ leadId: lead.id, templateKey: `followup_${d}`, runAt: new Date(now + d * 86_400_000) }))),
    ];
    if (jobs.length) await tx.insert(followupJobs).values(jobs);
    return lead;
  });
}

function parseUtm(raw?: string): Record<string, string> {
  try {
    const o = JSON.parse(raw || "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(o).filter(([k, v]) => /^utm_\w{1,20}$/.test(k) && typeof v === "string").map(([k, v]) => [k, String(v).slice(0, 200)]));
  } catch { return {}; }
}

export async function setStatus(leadId: number, status: Status, order?: { amount?: number; currency?: string }) {
  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
  if (!lead) throw new Error("Lead not found");
  if (lead.status !== status) {
    await db.update(leads).set({ status, updatedAt: new Date() }).where(eq(leads.id, leadId));
    await addNote(leadId, "system", "internal", `Status: ${STATUS_LABELS[lead.status as Status] ?? lead.status} → ${STATUS_LABELS[status]}`);
    if (status !== "new") await cancelFollowups(leadId, `status changed to ${status}`);
  }
  if (status === "won") {
    const total = order?.amount ?? (lead.quantity && lead.targetPrice ? lead.quantity * Number(lead.targetPrice) : null);
    const [made] = await db.insert(orders).values({ leadId, totalAmount: total?.toString() ?? null, currency: order?.currency || "USD", status: "confirmed" })
      .onConflictDoNothing({ target: orders.leadId }).returning();
    if (made) await addNote(leadId, "system", "internal", "Order created", total ? `${total} ${made.currency}` : "Amount not set yet");
  }
}

/** A buyer replied (webhook or logged by hand). */
export async function logInbound(leadId: number, channel: string, subject: string, body: string) {
  await addNote(leadId, channel, "in", subject, body);
  await db.update(leads).set({ updatedAt: new Date() }).where(eq(leads.id, leadId));
  await db.update(leads).set({ status: "contacted" }).where(and(eq(leads.id, leadId), inArray(leads.status, ["new", "stale"])));
  await cancelFollowups(leadId, "buyer replied");
}

export function templateVars(lead: Lead, slug: Slug, facts: { moq: number; sampleDays: number }, unsubscribeUrl: string) {
  return {
    contact_name: lead.contactName || "there", company: lead.company || "your company", product: lead.productInterest || "your products",
    quantity: lead.quantity?.toLocaleString("en-GB") ?? "the requested", country: lead.country || "", business_name: businesses[slug].name,
    moq: String(facts.moq), sample_days: String(facts.sampleDays), unsubscribe_url: unsubscribeUrl,
  };
}

/** One-click reply from the admin panel. */
export async function sendReply(leadId: number, subject: string, body: string) {
  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
  if (!lead?.email) throw new Error("This lead has no email address.");
  const result = await sendEmail({ to: lead.email, subject, text: body });
  await addNote(leadId, "email", "out", result === "sent" ? subject : `[Not sent, email not configured] ${subject}`, body);
  await cancelFollowups(leadId, "owner replied");
  if (lead.status === "new" || lead.status === "stale") await setStatus(leadId, "contacted");
  return result;
}
export { defaultTemplates, render };
