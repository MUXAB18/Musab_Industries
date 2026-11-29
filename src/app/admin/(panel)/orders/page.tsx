import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, orders, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { categoryName, pickCategory } from "@/lib/categories";
import { ORDER_STATUSES, ORDER_LABELS, money, orderNo, paymentState } from "@/lib/order-status";
import { inView, isLate, orderCategory, orderSearch, owing, view, type OrderQuery } from "@/lib/order-query";
import { queryString } from "@/lib/lead-query";
import CategoryTabs from "@/components/admin/CategoryTabs";
import Icon from "@/components/admin/icons";
import { Badge, Flash, Title } from "@/components/admin/ui";
import { pkDay } from "@/lib/social-time";

const SIZE = 50;
const day = (d: string | null) => (d ? new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${d}T00:00:00Z`)) : "-");

export default async function Orders({ searchParams }: { searchParams: Promise<OrderQuery> }) {
  await requireUser();
  const raw = await searchParams;
  const category = pickCategory(raw.business), q = { ...raw, business: category ?? undefined };
  const show = view(q), search = orderSearch(q), page = Math.max(1, Number(q.page) || 1);
  const base = () => db.select({ slug: businesses.slug, n: sql<number>`count(*)::int` }).from(orders).leftJoin(businesses, eq(businesses.id, orders.businessId));
  const [rows, byStage, [late], byCategory, due] = await Promise.all([
    db.select({ o: orders, slug: businesses.slug }).from(orders).leftJoin(businesses, eq(businesses.id, orders.businessId))
      .where(and(search, orderCategory(q), inView(show))).orderBy(desc(orders.createdAt), desc(orders.id)).limit(SIZE).offset((page - 1) * SIZE),
    db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).leftJoin(businesses, eq(businesses.id, orders.businessId)).where(and(search, orderCategory(q))).groupBy(orders.status),
    base().where(and(search, orderCategory(q), isLate)).groupBy(businesses.slug).then((r) => [{ n: r.reduce((a, x) => a + x.n, 0) }]),
    base().where(and(search, inView(show))).groupBy(businesses.slug),
    db.select({ currency: orders.currency, amount: sql<string>`sum(${owing})` }).from(orders).leftJoin(businesses, eq(businesses.id, orders.businessId))
      .where(and(orderCategory(q), sql`${orders.status} <> 'cancelled'`)).groupBy(orders.currency).orderBy(orders.currency),
  ]);
  const count = (s: string) => byStage.find((r) => r.status === s)?.n ?? 0;
  const all = byStage.reduce((a, r) => a + r.n, 0), open = all - count("delivered") - count("cancelled");
  const shown = show === "all" ? all : show === "open" ? open : show === "late" ? late.n : count(show);
  const link = (change: Record<string, string | undefined>) => `/admin/orders?${queryString(q, { page: undefined, ...change })}`;
  const toCollect = due.filter((d) => Number(d.amount) > 0).map((d) => money(d.amount, d.currency));
  const today = pkDay(new Date());
  const views: [string, string, number][] = [["open", "In progress", open], ["late", "Late", late.n], ...ORDER_STATUSES.map((s): [string, string, number] => [s, ORDER_LABELS[s], count(s)]), ["all", "All", all]];
  return (
    <>
      <Title actions={<div className="d-top"><a href={`/admin/orders/export?${queryString(q, { page: undefined })}`} className="a-btn ghost"><Icon name="download" size={18} />Download</a><Link href={`/admin/orders/new${category ? `?business=${category}` : ""}`} className="a-btn"><Icon name="plus" size={18} />New order</Link></div>}>{category ? `${categoryName(category)} orders` : "All orders"}</Title>
      <Flash q={q} />
      <CategoryTabs path="/admin/orders" current={category} extra={{ status: q.status, q: q.q }} counts={Object.fromEntries(byCategory.map((r) => [r.slug ?? "none", r.n]))} />
      <ul className="a-sums">
        <li><Link href={link({ status: undefined })}><span>In progress</span><b>{open}</b></Link></li>
        <li className={late.n ? "bad" : ""}><Link href={link({ status: "late" })}><span>Late</span><b>{late.n}</b></Link></li>
        <li><Link href={link({ status: "shipped" })}><span>On the way</span><b>{count("shipped")}</b></Link></li>
        <li><div><span>Still to be paid</span><b>{toCollect.length ? toCollect.join(" + ") : "0"}</b></div></li>
      </ul>
      <nav className="a-tabs small" aria-label="Stage">{views.map(([v, label, n]) => <Link key={v} href={link({ status: v === "open" ? undefined : v })} aria-current={show === v ? "page" : undefined}>{label} ({n})</Link>)}</nav>
      <form className="a-card a-filters" key={queryString(q)}>
        {category && <input type="hidden" name="business" value={category} />}
        {q.status && <input type="hidden" name="status" value={q.status} />}
        <label className="a-grow">Search<input name="q" type="search" defaultValue={q.q} placeholder="Order number, buyer, email, phone or tracking number" /></label>
        <button className="a-btn">Search</button><Link href={category ? `/admin/orders?business=${category}` : "/admin/orders"} className="a-btn ghost">Clear</Link>
      </form>
      <section className="a-card">
        {rows.length ? <div className="a-scroll"><table>
          <thead><tr><th>Order</th><th>Buyer</th><th>Category</th><th>Stage</th><th>Total</th><th>Payment</th><th>Due</th><th>Tracking</th></tr></thead>
          <tbody>{rows.map(({ o, slug }) => {
            const overdue = !!o.dueDate && o.dueDate < today && o.status !== "delivered" && o.status !== "cancelled";
            return (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`}>{orderNo(o.id)}</Link></td>
                <td>{o.company || o.customerName || "-"}<br /><span className="a-muted">{[o.company ? o.customerName : "", o.country].filter(Boolean).join(" · ")}</span></td>
                <td>{categoryName(slug)}</td>
                <td><Badge status={o.status} /></td>
                <td>{money(o.totalAmount, o.currency)}</td>
                <td>{paymentState(o.totalAmount, o.paidAmount)}{Number(o.paidAmount) > 0 && <><br /><span className="a-muted">{money(o.paidAmount, o.currency)} received</span></>}</td>
                <td className={overdue ? "a-hot" : ""}>{day(o.dueDate)}{overdue ? " late" : ""}</td>
                <td>{o.trackingNumber ? <>{o.trackingNumber}<br /><span className="a-muted">{o.courier}</span></> : "-"}</td>
              </tr>
            );
          })}</tbody>
        </table></div> : <p className="a-muted">No orders here{q.q ? " for this search" : " yet"}. An order is made when a lead is marked Won, or <Link href="/admin/orders/new">create one now</Link>.</p>}
        {shown > SIZE && <div className="a-row">{page > 1 && <Link className="a-btn ghost" href={link({ page: String(page - 1) })}>Newer</Link>}{page * SIZE < shown && <Link className="a-btn ghost" href={link({ page: String(page + 1) })}>Older</Link>}</div>}
      </section>
    </>
  );
}
