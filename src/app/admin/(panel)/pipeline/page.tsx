import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, leads, businesses, orders } from "@/db";
import { requireUser } from "@/lib/auth";
import { STATUSES, STATUS_LABELS } from "@/lib/leads";
import { SLUGS, businesses as config } from "@/config/businesses";
import { saveOrder } from "../../actions/leads";
import Board from "@/components/admin/Board";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";

export default async function Pipeline({ searchParams }: { searchParams: Promise<{ business?: string; msg?: string; error?: string }> }) {
  await requireUser();
  const q = await searchParams;
  const only = q.business ? eq(businesses.slug, q.business) : sql`true`;
  const [rows, orderRows] = await Promise.all([
    db.select({ lead: leads }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).where(only).orderBy(desc(leads.score), desc(leads.createdAt)).limit(500),
    db.select({ order: orders, company: leads.company, name: leads.contactName }).from(orders).innerJoin(leads, eq(leads.id, orders.leadId)).innerJoin(businesses, eq(businesses.id, leads.businessId)).where(only).orderBy(desc(orders.createdAt)).limit(100),
  ]);
  return (
    <>
      <Title actions={<form className="a-row"><select name="business" defaultValue={q.business ?? ""} aria-label="Business"><option value="">All businesses</option>{SLUGS.map((s) => <option key={s} value={s}>{config[s].name}</option>)}</select><button className="a-btn ghost">Show</button></form>}>Pipeline</Title>
      <Flash q={q} />
      <p className="a-muted">Drag a card, or use its menu. Moving a lead to Won creates an order.</p>
      <Board columns={STATUSES.map((s) => ({ id: s, label: STATUS_LABELS[s] }))} cards={rows.map(({ lead }) => ({ id: lead.id, status: lead.status, company: lead.company || lead.contactName || `Lead ${lead.id}`, detail: [lead.productInterest, lead.quantity ? `${lead.quantity.toLocaleString("en-GB")} pcs` : "", lead.country].filter(Boolean).join(" · "), score: lead.score, hot: lead.isHot }))} />
      <section className="a-card">
        <h2>Orders</h2>
        {orderRows.length ? <div className="a-scroll"><table><thead><tr><th>Order</th><th>Buyer</th><th>Created</th><th>Amount, currency and status</th></tr></thead><tbody>
          {orderRows.map(({ order, company, name }) => (
            <tr key={order.id}><td>#{order.id}</td><td><Link href={`/admin/leads/${order.leadId}`}>{company || name}</Link></td><td>{fmt(order.createdAt, false)}</td>
              <td><form action={saveOrder} className="a-row">
                <input type="hidden" name="orderId" value={order.id} />
                <input name="amount" type="number" step="0.01" min={0} defaultValue={order.totalAmount ?? ""} aria-label="Amount" style={{ width: 120 }} />
                <input name="currency" defaultValue={order.currency} maxLength={3} aria-label="Currency" style={{ width: 70 }} />
                <select name="status" defaultValue={order.status} aria-label="Order status">{["quoted", "confirmed", "in_production", "shipped", "delivered"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select>
                <Submit className="a-btn ghost">Save</Submit>
              </form></td></tr>
          ))}
        </tbody></table></div> : <p className="a-muted">No orders yet.</p>}
      </section>
    </>
  );
}
