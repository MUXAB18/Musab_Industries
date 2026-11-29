// What can be done to an order. Every function throws an Error whose message is fit to show on screen.
import { eq, sql } from "drizzle-orm";
import { db, orders, orderEvents, leads } from "@/db";
import { money, orderLabel, isOrderStatus, type OrderStatus } from "./order-status";

export type Item = { name: string; quantity: number; unitPrice: number | null };
export type OrderDetails = {
  businessId: number; customerName: string | null; company: string | null; email: string | null; phone: string | null; country: string | null;
  items: Item[]; amount: number | null; currency: string; dueDate: string | null; courier: string | null; trackingNumber: string | null; shippingAddress: string | null; notes: string | null;
};
type Exec = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

const cents = (n: number) => Math.round(n * 100) / 100;
/** Priced lines add up to the total. With no prices at all, the amount typed by hand is used. */
export function totalOf(items: Item[], amount: number | null) {
  const priced = items.filter((i) => i.unitPrice != null);
  if (priced.length && priced.length < items.length) throw new Error("Give every item a unit price, or leave all of them empty and type the total.");
  return priced.length ? cents(priced.reduce((sum, i) => sum + i.quantity * i.unitPrice!, 0)) : amount;
}

function check(d: OrderDetails) {
  if (!d.customerName && !d.company) throw new Error("Enter the buyer's name or company.");
  if (!/^[A-Z]{3}$/.test(d.currency)) throw new Error("Currency is three letters, for example USD.");
  if (d.amount != null && (d.amount < 0 || d.amount > 1e10)) throw new Error("The total must be zero or more.");
  if (d.items.some((i) => !i.name || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 1e8 || (i.unitPrice != null && (i.unitPrice < 0 || i.unitPrice > 1e8))))
    throw new Error("Each item needs a name, a whole quantity and, if given, a price of zero or more.");
  const total = totalOf(d.items, d.amount);
  const { amount: _, items, ...rest } = d;
  return { ...rest, items, totalAmount: total == null ? null : String(total) };
}

const event = (exec: Exec, orderId: number, status: string, note: string, actor: string | null) => exec.insert(orderEvents).values({ orderId, status, note, actor });

export async function findOrder(id: number) {
  const [o] = await db.select().from(orders).where(eq(orders.id, id));
  if (!o) throw new Error("That order no longer exists.");
  return o;
}

export async function createOrder(details: OrderDetails, opts: { leadId?: number | null; status?: OrderStatus; actor?: string | null } = {}, exec: Exec = db) {
  const status = opts.status ?? "confirmed";
  const [o] = await exec.insert(orders).values({ ...check(details), leadId: opts.leadId ?? null, status }).returning();
  await event(exec, o.id, status, `Order created${o.totalAmount ? `, ${money(o.totalAmount, o.currency)}` : ""}.`, opts.actor ?? null);
  return o;
}

/** The first order of a won lead. A lead that already has one is left alone. */
export async function orderFromLead(leadId: number, over: { amount?: number; currency?: string } = {}, actor: string | null = null) {
  return db.transaction(async (tx) => {
    // Two people marking the same lead won must not make two orders.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('order-lead'), ${leadId}::int)`);
    const [have] = await tx.select({ id: orders.id }).from(orders).where(eq(orders.leadId, leadId)).limit(1);
    if (have) return null;
    const [lead] = await tx.select().from(leads).where(eq(leads.id, leadId));
    if (!lead) return null;
    const price = lead.targetPrice ? Number(lead.targetPrice) : null;
    // A typed amount wins over the buyer's target price.
    const items = lead.quantity ? [{ name: lead.productInterest || "Order", quantity: lead.quantity, unitPrice: over.amount == null ? price : null }] : [];
    return createOrder({
      businessId: lead.businessId, customerName: lead.contactName, company: lead.company, email: lead.email || null, phone: lead.phone, country: lead.country,
      items, amount: over.amount ?? null, currency: over.currency?.toUpperCase().slice(0, 3) || "USD", dueDate: null, courier: null, trackingNumber: null, shippingAddress: null, notes: null,
    }, { leadId, actor }, tx);
  });
}

export async function updateOrder(id: number, details: OrderDetails, actor: string) {
  const old = await findOrder(id);
  const next = check(details);
  await db.update(orders).set({ ...next, updatedAt: new Date() }).where(eq(orders.id, id));
  const changes = [
    old.totalAmount !== next.totalAmount && Number(old.totalAmount) !== Number(next.totalAmount) ? `total ${money(next.totalAmount, next.currency)}` : "",
    (old.dueDate ?? null) !== next.dueDate ? `due date ${next.dueDate ?? "removed"}` : "",
    (old.trackingNumber ?? null) !== next.trackingNumber ? `tracking ${next.trackingNumber ?? "removed"}` : "",
    (old.courier ?? null) !== next.courier ? `courier ${next.courier ?? "removed"}` : "",
  ].filter(Boolean);
  await event(db, id, old.status, changes.length ? `Changed: ${changes.join(", ")}.` : "Details saved.", actor);
}

export async function moveOrder(id: number, status: string, note: string, actor: string) {
  if (!isOrderStatus(status)) throw new Error("Unknown order stage.");
  const old = await findOrder(id);
  const text = note.trim().slice(0, 1000);
  if (old.status === status && !text) throw new Error("Choose a different stage, or write a note.");
  await db.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, id));
  const moved = old.status === status ? "" : `Stage: ${orderLabel(old.status)} → ${orderLabel(status)}.`;
  await event(db, id, status, [moved, text].filter(Boolean).join(" "), actor);
}

/** Money received. A negative amount corrects a mistake. */
export async function recordPayment(id: number, amount: number, note: string, actor: string) {
  if (!Number.isFinite(amount) || !amount || Math.abs(amount) > 1e10) throw new Error("Enter the amount received.");
  return db.transaction(async (tx) => {
    // Added in the database, so two payments entered at once are both kept.
    const [o] = await tx.update(orders).set({ paidAmount: sql`${orders.paidAmount} + ${String(cents(amount))}::numeric`, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    if (!o) throw new Error("That order no longer exists.");
    if (Number(o.paidAmount) < 0) throw new Error("That would make the amount paid less than zero.");
    await event(tx, id, o.status, `${amount > 0 ? "Payment received" : "Payment corrected"}: ${money(cents(amount), o.currency)}.${note.trim() ? ` ${note.trim().slice(0, 500)}` : ""}`, actor);
    return o;
  });
}

/** Only an order that was cancelled and never paid can be removed for good. */
export async function deleteOrder(id: number) {
  const o = await findOrder(id);
  if (o.status !== "cancelled" || Number(o.paidAmount)) throw new Error("Only a cancelled order with no payments can be deleted.");
  await db.delete(orders).where(eq(orders.id, id));
}
