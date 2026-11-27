"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, leads, orders, businesses as businessRows } from "@/db";
import { requireUser } from "@/lib/auth";
import { STATUSES, addNote, cancelFollowups, logInbound, sendReply, setStatus, type Status } from "@/lib/leads";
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

const ORDER_STATUSES = ["quoted", "confirmed", "in_production", "shipped", "delivered"];
export async function saveOrder(form: FormData) {
  await requireUser();
  const id = Number(form.get("orderId")), back = str(form, "back").startsWith("/admin") ? str(form, "back") : "/admin/pipeline";
  const status = str(form, "status");
  if (!ORDER_STATUSES.includes(status)) done(back, "Unknown order status.", true);
  await db.update(orders).set({ status, totalAmount: num(form, "amount")?.toString() ?? null, currency: str(form, "currency").toUpperCase().slice(0, 3) || "USD" }).where(eq(orders.id, id));
  revalidatePath("/admin", "layout");
  done(back, "Order saved.");
}

export async function deleteLead(form: FormData) {
  await requireUser("owner");
  const id = Number(form.get("id"));
  if (str(form, "confirm") !== "DELETE") done(page(id), "Type DELETE to confirm.", true);
  const [o] = await db.select({ id: orders.id }).from(orders).where(eq(orders.leadId, id));
  if (o) done(page(id), "This lead has an order, so it cannot be deleted.", true);
  await db.delete(leads).where(eq(leads.id, id));
  revalidatePath("/admin", "layout");
  done("/admin/leads", "Lead and its history deleted.");
}
