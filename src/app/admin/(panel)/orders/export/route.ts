import { and, desc, eq } from "drizzle-orm";
import { db, orders, businesses } from "@/db";
import { currentUser } from "@/lib/auth";
import { categoryName, pickCategory } from "@/lib/categories";
import { orderLabel, orderNo } from "@/lib/order-status";
import { inView, orderCategory, orderSearch, view } from "@/lib/order-query";
import { csv, csvFile } from "@/lib/csv";
import { pkDay } from "@/lib/social-time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first.", { status: 401 });
  const raw = Object.fromEntries(new URL(req.url).searchParams), q = { ...raw, business: pickCategory(raw.business) ?? undefined };
  const rows = await db.select({ o: orders, slug: businesses.slug }).from(orders).leftJoin(businesses, eq(businesses.id, orders.businessId))
    .where(and(orderSearch(q), orderCategory(q), inView(view(q)))).orderBy(desc(orders.createdAt)).limit(10_000);
  const head = ["order", "created", "category", "stage", "company", "name", "email", "phone", "country", "items", "currency", "total", "paid", "due_date", "courier", "tracking_number", "shipping_address", "notes"];
  const body = csv(head, rows.map(({ o, slug }) => [orderNo(o.id), o.createdAt, categoryName(slug), orderLabel(o.status), o.company, o.customerName, o.email, o.phone, o.country,
    (o.items ?? []).map((i) => `${i.quantity} x ${i.name}${i.unitPrice == null ? "" : ` @ ${i.unitPrice}`}`).join("; "), o.currency, o.totalAmount, o.paidAmount, o.dueDate, o.courier, o.trackingNumber, o.shippingAddress, o.notes]));
  return csvFile(`musab-orders-${q.business ? `${q.business}-` : ""}${pkDay(new Date())}.csv`, body);
}
