import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, orders, orderEvents, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { categoryName } from "@/lib/categories";
import { ORDER_STAGES, ORDER_STATUSES, ORDER_LABELS, money, nextStage, orderNo, paymentState } from "@/lib/order-status";
import { addPayment, changeStage, removeOrder, saveOrder } from "../../../actions/orders";
import ActionForm from "@/components/admin/ActionForm";
import OrderFields from "@/components/admin/OrderFields";
import Submit from "@/components/admin/Submit";
import Icon from "@/components/admin/icons";
import { Badge, Flash, Title, fmt } from "@/components/admin/ui";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [row] = await db.select({ o: orders, slug: businesses.slug }).from(orders).leftJoin(businesses, eq(businesses.id, orders.businessId)).where(eq(orders.id, id));
  if (!row) notFound();
  const { o } = row, slug = row.slug ?? "clothing";
  const history = await db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.id));
  const at = (ORDER_STAGES as readonly string[]).indexOf(o.status), next = nextStage(o.status);
  const balance = Number(o.totalAmount ?? 0) - Number(o.paidAmount);
  return (
    <>
      <Link href={`/admin/orders?business=${slug}`} className="a-muted">← {categoryName(slug)} orders</Link>
      <Title actions={<div className="d-top"><Badge status={o.status} />{o.leadId && <Link href={`/admin/leads/${o.leadId}`} className="a-btn ghost">Open the lead</Link>}</div>}>{orderNo(o.id)} · {o.company || o.customerName}</Title>
      <p className="a-muted">{categoryName(slug)} · created {fmt(o.createdAt)}</p>
      <Flash q={await searchParams} />
      <section className="a-card" aria-label="Order tracking">
        <h2>Tracking</h2>
        {o.status === "cancelled" ? <p className="a-flash bad">This order is cancelled.</p> : (
          <ol className="a-track">{ORDER_STAGES.map((s, i) => <li key={s} className={i < at || o.status === "delivered" ? "past" : i === at ? "now" : ""} aria-current={i === at ? "step" : undefined}><i>{i < at || o.status === "delivered" ? <Icon name="check" size={16} /> : i + 1}</i><span>{ORDER_LABELS[s]}</span></li>)}</ol>
        )}
        {(o.courier || o.trackingNumber || o.dueDate) && <p>{[o.dueDate && `Due ${o.dueDate}`, o.courier, o.trackingNumber && `Tracking ${o.trackingNumber}`].filter(Boolean).join(" · ")}</p>}
        <div className="a-row">
          {next && (
            <form action={changeStage}>
              <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={next} />
              <Submit>Move to {ORDER_LABELS[next]}</Submit>
            </form>
          )}
        </div>
        <details><summary>Choose any stage, or add a note</summary>
          <form action={changeStage} className="a-row" key={`${o.status}-${history.length}`}>
            <input type="hidden" name="id" value={id} />
            <label>Stage<select name="status" defaultValue={o.status}>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_LABELS[s]}</option>)}</select></label>
            <label className="a-grow">Note<input name="note" maxLength={1000} placeholder="For example: cutting started" /></label>
            <Submit className="a-btn ghost">Save</Submit>
          </form>
        </details>
      </section>
      <div className="a-cols">
        <section className="a-card">
          <h2>Payment</h2>
          <dl className="a-dl">
            <div><dt>Total</dt><dd>{money(o.totalAmount, o.currency)}</dd></div>
            <div><dt>Received</dt><dd>{money(o.paidAmount, o.currency)}</dd></div>
            <div><dt>Still to pay</dt><dd>{o.totalAmount ? money(Math.max(0, balance), o.currency) : "-"}</dd></div>
            <div><dt>State</dt><dd>{paymentState(o.totalAmount, o.paidAmount)}</dd></div>
          </dl>
          <form action={addPayment} className="a-row" key={o.paidAmount}>
            <input type="hidden" name="id" value={id} />
            <label>Amount received ({o.currency})<input name="amount" type="number" step="0.01" required /></label>
            <label className="a-grow">Note<input name="note" maxLength={500} placeholder="For example: bank transfer, advance" /></label>
            <Submit>Record payment</Submit>
          </form>
          <p className="a-muted">This only keeps a record. No money is moved. To correct a mistake, enter the amount with a minus sign.</p>
        </section>
        <section className="a-card">
          <h2>History</h2>
          <ol className="a-timeline">{history.map((h) => <li key={h.id}><p><b>{h.note}</b></p><p><span>{fmt(h.createdAt)} · {ORDER_LABELS[h.status as keyof typeof ORDER_LABELS] ?? h.status}{h.actor ? ` · ${h.actor}` : ""}</span></p></li>)}</ol>
          {!history.length && <p className="a-muted">No history for this order yet.</p>}
        </section>
      </div>
      <section className="a-card">
        <h2>Order details</h2>
        <ActionForm action={saveOrder} submit="Save order" key={String(o.updatedAt)}>
          <input type="hidden" name="id" value={id} />
          <OrderFields order={o} business={slug} />
        </ActionForm>
      </section>
      {user.role === "owner" && o.status === "cancelled" && !Number(o.paidAmount) && (
        <details className="a-card"><summary>Delete this order</summary>
          <form action={removeOrder} className="a-form"><input type="hidden" name="id" value={id} /><label>Type DELETE to remove this cancelled order for good<input name="confirm" autoComplete="off" /></label><Submit className="a-btn danger">Delete order</Submit></form>
        </details>
      )}
    </>
  );
}
