import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, leads, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { pickCategory } from "@/lib/categories";
import { ORDER_STAGES, ORDER_LABELS } from "@/lib/order-status";
import { addOrder } from "../../../actions/orders";
import ActionForm from "@/components/admin/ActionForm";
import OrderFields, { type OrderStart } from "@/components/admin/OrderFields";
import { Title } from "@/components/admin/ui";

export default async function NewOrder({ searchParams }: { searchParams: Promise<{ lead?: string; business?: string }> }) {
  await requireUser();
  const q = await searchParams, leadId = Number(q.lead) || 0;
  const [from] = leadId ? await db.select({ lead: leads, slug: businesses.slug }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).where(eq(leads.id, leadId)) : [];
  const l = from?.lead;
  const start: OrderStart = l ? {
    company: l.company, customerName: l.contactName, email: l.email || null, phone: l.phone, country: l.country,
    items: l.quantity ? [{ name: l.productInterest || "Order", quantity: l.quantity, unitPrice: l.targetPrice ? Number(l.targetPrice) : null }] : [],
  } : {};
  return (
    <>
      <Link href={l ? `/admin/leads/${l.id}` : "/admin/orders"} className="a-muted">← {l ? "Back to the lead" : "All orders"}</Link>
      <Title>New order</Title>
      <section className="a-card">
        <ActionForm action={addOrder} submit="Create order">
          {l && <input type="hidden" name="leadId" value={l.id} />}
          <OrderFields order={start} business={from?.slug ?? pickCategory(q.business) ?? "clothing"} />
          <label className="a-short">Stage now<select name="status" defaultValue="confirmed">{ORDER_STAGES.map((s) => <option key={s} value={s}>{ORDER_LABELS[s]}</option>)}</select></label>
        </ActionForm>
      </section>
    </>
  );
}
