"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, leads, orders, businesses as businessRows } from "@/db";
import { requireUser } from "@/lib/auth";
import { z } from "zod";
import { STATUSES, STATUS_LABELS, addNote, businessId, cancelFollowups, createLead, logInbound, sendReply, setStatus, type Status } from "@/lib/leads";
import { LEAD_SOURCES } from "@/lib/lead-sources";
import { categoryName } from "@/lib/categories";
import { attempt } from "./attempt";
import { draftReply } from "@/lib/ai";
import { getFacts } from "@/lib/settings";
import { interactions } from "@/db";
import type { Slug } from "@/config/businesses";
import { errText } from "@/lib/log";
import { done, num, pkTime, str } from "./util";

const isStatus = (s: string): s is Status => (STATUSES as readonly string[]).includes(s);
const page = (id: number) => `/admin/leads/${id}`;

export async function changeStatus(form: FormData) {
  await requireUser();
  const id = Number(form.get("id")), status = str(form, "status");
  if (!isStatus(status)) done(page(id), "Unknown status.", true);
  await setStatus(id, status, { amount: num(form, "amount") ?? undefined, currency: str(form, "currency") || undefined });
  revalidatePath("/admin", "layout");
  done(page(id), "Status saved.");
}
/** Used by the pipeline board. */
export async function moveLead(id: number, status: string) {
  await requireUser();
  if (!Number.isInteger(id) || !isStatus(status)) return;
  await setStatus(id, status);
  revalidatePath("/admin", "layout");
}

export async function reply(form: FormData) {
  await requireUser();
  const id = Number(form.get("id")), subject = str(form, "subject"), body = str(form, "body");
  if (!subject || !body) done(page(id), "Write a subject and a message.", true);
  if (/\{\{\s*\w+\s*\}\}/.test(subject + body)) done(page(id), "The message still contains a {{placeholder}}.", true);
  let result;
  try { result = await sendReply(id, subject, body); }
  catch (e) { done(page(id), errText(e), true); }
  revalidatePath("/admin", "layout");
  done(page(id), result === "sent" ? "Reply sent." : "Recorded, but NOT sent: email is not configured yet.", result !== "sent");
}

export async function aiReply(leadId: number): Promise<{ subject?: string; body?: string; error?: string }> {
  await requireUser();
  try {
    const [row] = await db.select({ lead: leads, slug: businessRows.slug }).from(leads).innerJoin(businessRows, eq(businessRows.id, leads.businessId)).where(eq(leads.id, leadId));
    if (!row) return { error: "Lead not found." };
    const history = await db.select().from(interactions).where(and(eq(interactions.leadId, leadId), eq(interactions.channel, "email"))).orderBy(interactions.createdAt);
    return await draftReply(row.slug as Slug, row.lead, (await getFacts(row.slug as Slug)).moq,
      history.slice(-6).map((h) => `${h.direction === "in" ? "Buyer" : "Us"}: ${h.subject}\n${h.body?.slice(0, 1500)}`).join("\n\n"));
  } catch (e) { return { error: errText(e) }; }
}

export async function addActivity(form: FormData) {
  await requireUser();
  const id = Number(form.get("id")), kind = str(form, "kind"), text = str(form, "body");
  const when = pkTime(str(form, "next"));
  if (!text) done(page(id), "Write something first.", true);
  if (kind.startsWith("reply_")) await logInbound(id, kind.slice(6), "Reply from buyer", text);
  else {
    const channel = ["note", "call", "whatsapp", "email"].includes(kind) ? kind : "note";
    await addNote(id, channel, channel === "note" ? "internal" : "out", { note: "Note", call: "Phone call", whatsapp: "WhatsApp message sent", email: "Email sent elsewhere" }[channel]!, text, when);
    if (channel !== "note") await cancelFollowups(id, `owner contacted the buyer by ${channel}`);
  }
  revalidatePath("/admin", "layout");
  done(page(id), "Added to the timeline.");
}

export async function stopFollowups(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  const n = await cancelFollowups(id, "cancelled by owner");
  done(page(id), `${n} follow-up(s) cancelled.`);
}

// ---- Typing in and correcting leads ---------------------------------------------------------

const optional = (max: number) => z.string().trim().max(max);
const leadSchema = z.object({
  business: z.enum(["clothing", "leather", "surgical"], { message: "Choose a category." }),
  name: z.string().trim().min(2, "Enter the buyer's name.").max(100),
  company: optional(140), email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email, or leave it empty.").max(160)]),
  phone: optional(40), country: optional(80), companyWebsite: optional(200), category: optional(80),
  quantity: z.union([z.literal(""), z.coerce.number().int("Quantity is a whole number.").min(1, "Quantity is at least 1.").max(10_000_000)]),
  targetPrice: z.union([z.literal(""), z.coerce.number().positive("Price is above zero.").max(10_000_000)]),
  details: optional(4000),
});
function leadFrom(form: FormData) {
  const p = leadSchema.safeParse(Object.fromEntries(["business", "name", "company", "email", "phone", "country", "companyWebsite", "category", "quantity", "targetPrice", "details"].map((k) => [k, str(form, k)])));
  if (!p.success) throw new Error(p.error.issues[0].message);
  if (!p.data.email && !p.data.phone) throw new Error("Enter an email or a phone number, so the buyer can be reached.");
  return p.data;
}

/** An enquiry that arrived by phone, WhatsApp, at a fair, or anywhere else outside the website. */
export async function addLead(form: FormData) {
  await requireUser();
  return attempt(async () => {
    const d = leadFrom(form), source = str(form, "source");
    const lead = await createLead({
      ...d, details: d.details || "Added by hand.", quantity: d.quantity === "" ? undefined : d.quantity, targetPrice: d.targetPrice === "" ? undefined : d.targetPrice,
      source: LEAD_SOURCES.includes(source) ? source : "other", origin: "Lead added by hand", quiet: form.get("autoEmail") !== "on",
    });
    return [page(lead.id), "Lead added."];
  });
}

export async function editLead(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  return attempt(async () => {
    const d = leadFrom(form);
    const [old] = await db.select({ businessId: leads.businessId }).from(leads).where(eq(leads.id, id));
    if (!old) throw new Error("That lead no longer exists.");
    const bId = await businessId(d.business);
    await db.update(leads).set({
      businessId: bId, contactName: d.name, company: d.company || null, email: d.email, phone: d.phone || null, country: d.country || null,
      companyWebsite: d.companyWebsite || null, productInterest: d.category || null, quantity: d.quantity === "" ? null : d.quantity,
      targetPrice: d.targetPrice === "" ? null : String(d.targetPrice), message: d.details || null, updatedAt: new Date(),
    }).where(eq(leads.id, id));
    await addNote(id, "system", "internal", old.businessId === bId ? "Details corrected" : `Moved to ${categoryName(d.business)}`);
    return [page(id), "Lead saved."];
  });
}

/** Ticked leads on the list, all moved to one stage. */
export async function bulkStatus(form: FormData) {
  await requireUser();
  const back = str(form, "back").startsWith("/admin/leads") ? str(form, "back") : "/admin/leads";
  const status = str(form, "status"), chosen = form.getAll("lead").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 100);
  if (!isStatus(status)) done(back, "Choose the stage to move them to.", true);
  if (!chosen.length) done(back, "Tick at least one lead.", true);
  for (const id of chosen) await setStatus(id, status);
  revalidatePath("/admin", "layout");
  done(back, `${chosen.length} lead(s) moved to ${STATUS_LABELS[status]}.`);
}

export async function deleteLead(form: FormData) {
  await requireUser("owner");
  const id = Number(form.get("id"));
  if (str(form, "confirm") !== "DELETE") done(page(id), "Type DELETE to confirm.", true);
  const [o] = await db.select({ id: orders.id }).from(orders).where(eq(orders.leadId, id)).limit(1);
  if (o) done(page(id), "This lead has an order, so it cannot be deleted.", true);
  await db.delete(leads).where(eq(leads.id, id));
  revalidatePath("/admin", "layout");
  done("/admin/leads", "Lead and its history deleted.");
}
