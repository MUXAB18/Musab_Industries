import { CATEGORIES } from "@/lib/categories";
import { COUNTRIES } from "@/lib/countries";
import type { orders } from "@/db";

export type OrderStart = Partial<typeof orders.$inferSelect>;

/** Buyer, items and delivery fields, for a new order and for changing one. */
export default function OrderFields({ order, business }: { order: OrderStart; business: string }) {
  const items = order.items ?? [];
  const rows = [...items, ...Array.from({ length: items.length ? 3 : 4 }, () => null)];
  const priced = items.some((i) => i.unitPrice != null);
  return (
    <>
      <fieldset className="a-set"><legend>Buyer</legend>
        <div className="a-row">
          <label>Category<select name="business" defaultValue={business}>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
          <label>Company<input name="company" defaultValue={order.company ?? ""} maxLength={200} /></label>
          <label>Buyer name<input name="customerName" defaultValue={order.customerName ?? ""} maxLength={200} /></label>
        </div>
        <div className="a-row">
          <label>Email<input name="email" type="email" defaultValue={order.email ?? ""} /></label>
          <label>Phone or WhatsApp<input name="phone" type="tel" defaultValue={order.phone ?? ""} /></label>
          <label>Country<input name="country" list="countries" defaultValue={order.country ?? ""} /></label>
        </div>
        <datalist id="countries">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>
      </fieldset>
      <fieldset className="a-set"><legend>Items</legend>
        <p className="a-muted">Fill one line per product. With unit prices the total is added up for you. Save to get more empty lines.</p>
        <div className="a-scroll"><table className="a-items">
          <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th></tr></thead>
          <tbody>{rows.map((item, i) => (
            <tr key={i}>
              <td><input name="item:name" defaultValue={item?.name ?? ""} aria-label={`Item ${i + 1} product`} maxLength={200} /></td>
              <td><input name="item:qty" type="number" min={1} step={1} defaultValue={item?.quantity ?? ""} aria-label={`Item ${i + 1} quantity`} /></td>
              <td><input name="item:price" type="number" min={0} step="0.01" defaultValue={item?.unitPrice ?? ""} aria-label={`Item ${i + 1} unit price`} /></td>
            </tr>
          ))}</tbody>
        </table></div>
        <div className="a-row">
          <label>Total, only if the items have no prices<input name="amount" type="number" min={0} step="0.01" defaultValue={priced ? "" : order.totalAmount ?? ""} /></label>
          <label>Currency<input name="currency" defaultValue={order.currency ?? "USD"} maxLength={3} /></label>
        </div>
      </fieldset>
      <fieldset className="a-set"><legend>Delivery and tracking</legend>
        <div className="a-row">
          <label>Due date<input name="dueDate" type="date" defaultValue={order.dueDate ?? ""} /></label>
          <label>Courier or shipping company<input name="courier" defaultValue={order.courier ?? ""} placeholder="For example DHL" maxLength={100} /></label>
          <label>Tracking number<input name="trackingNumber" defaultValue={order.trackingNumber ?? ""} maxLength={120} /></label>
        </div>
        <label>Shipping address<textarea name="shippingAddress" rows={2} defaultValue={order.shippingAddress ?? ""} maxLength={600} /></label>
        <label>Notes for the team<textarea name="notes" rows={3} defaultValue={order.notes ?? ""} maxLength={4000} /></label>
      </fieldset>
    </>
  );
}
