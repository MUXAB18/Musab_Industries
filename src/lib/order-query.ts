// The filters of the order list, shared with its spreadsheet download.
import { eq, ilike, notInArray, or, sql, type SQL } from "drizzle-orm";
import { orders, businesses } from "@/db";
import { like } from "./lead-query";
import { isOrderStatus } from "./order-status";

export type OrderQuery = { business?: string; status?: string; q?: string; page?: string; msg?: string; error?: string };
/** Due before today in Pakistan, and still being worked on. */
export const isLate = sql`${orders.dueDate} < (now() at time zone 'Asia/Karachi')::date and ${orders.status} not in ('delivered','cancelled')`;
export const owing = sql`greatest(coalesce(${orders.totalAmount}, 0) - ${orders.paidAmount}, 0)`;

export function orderSearch(q: OrderQuery) {
  if (!q.q?.trim()) return undefined;
  const v = like(q.q.trim()), number = /^(?:mi-?)?0*(\d{1,9})$/i.exec(q.q.trim())?.[1];
  return or(ilike(orders.customerName, v), ilike(orders.company, v), ilike(orders.email, v), ilike(orders.phone, v), ilike(orders.trackingNumber, v), number ? eq(orders.id, Number(number)) : undefined);
}
/** "open" is the default view: everything still being worked on. */
export const view = (q: OrderQuery) => (q.status === "all" || q.status === "late" || isOrderStatus(q.status ?? "") ? q.status! : "open");
export function inView(v: string): SQL | undefined {
  if (v === "all") return undefined;
  if (v === "late") return isLate;
  return v === "open" ? notInArray(orders.status, ["delivered", "cancelled"]) : eq(orders.status, v);
}
export const orderCategory = (q: OrderQuery) => (q.business ? eq(businesses.slug, q.business) : undefined);
