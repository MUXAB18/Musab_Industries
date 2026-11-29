import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { categoryName, pickCategory } from "@/lib/categories";
import { like } from "@/lib/lead-query";
import { money } from "@/lib/order-status";
import CategoryTabs from "@/components/admin/CategoryTabs";
import { Title, fmt } from "@/components/admin/ui";

type Row = { key: string; company: string | null; name: string | null; email: string | null; phone: string | null; country: string | null; categories: string[]; leads: number; orders: number; lead_id: number | null; order_id: number | null; value: Record<string, number> | null; last: string };

export default async function Customers({ searchParams }: { searchParams: Promise<{ business?: string; q?: string }> }) {
  await requireUser();
  const q = await searchParams, category = pickCategory(q.business), search = q.q?.trim() ? like(q.q.trim()) : null;
  // A buyer is one email address; without one, one phone number; without either, one enquiry or order.
  const rows = (await db.execute(sql`
    with seen as (
      select coalesce(nullif(lower(l.email), ''), nullif(l.phone, ''), 'lead:' || l.id) as key, l.company, l.contact_name as name, nullif(l.email, '') as email, l.phone, l.country, b.slug, l.id as lead_id, null::int as order_id, l.created_at as at
      from leads l join businesses b on b.id = l.business_id
      union all
      select coalesce(nullif(lower(o.email), ''), nullif(o.phone, ''), 'order:' || o.id), o.company, o.customer_name, nullif(o.email, ''), o.phone, o.country, b.slug, null, o.id, o.created_at
      from orders o left join businesses b on b.id = o.business_id
    ), worth as (
      select key, jsonb_object_agg(currency, total) as value from (
        select coalesce(nullif(lower(email), ''), nullif(phone, ''), 'order:' || id) as key, currency, sum(total_amount) as total
        from orders where status <> 'cancelled' and total_amount is not null group by 1, 2
      ) t group by key
    )
    select s.key,
      (array_agg(s.company order by s.at desc) filter (where s.company is not null))[1] as company,
      (array_agg(s.name order by s.at desc) filter (where s.name is not null))[1] as name,
      (array_agg(s.email order by s.at desc) filter (where s.email is not null))[1] as email,
      (array_agg(s.phone order by s.at desc) filter (where s.phone is not null))[1] as phone,
      (array_agg(s.country order by s.at desc) filter (where s.country is not null))[1] as country,
      array_remove(array_agg(distinct s.slug), null) as categories,
      count(s.lead_id)::int as leads, count(s.order_id)::int as orders, max(s.lead_id) as lead_id, max(s.order_id) as order_id, w.value, max(s.at) as last
    from seen s left join worth w on w.key = s.key
    group by s.key, w.value
    having ${category ? sql`bool_or(s.slug = ${category})` : sql`true`}
      and ${search ? sql`bool_or(concat_ws(' ', s.company, s.name, s.email, s.phone, s.country) ilike ${search})` : sql`true`}
    order by last desc limit 300`)).rows as unknown as Row[];
  return (
    <>
      <Title>{category ? `${categoryName(category)} customers` : "Customers"}</Title>
      <p className="a-muted">Everyone who has sent an enquiry or placed an order.</p>
      <CategoryTabs path="/admin/customers" current={category} extra={{ q: q.q }} />
      <form className="a-card a-filters" key={`${category}-${q.q}`}>
        {category && <input type="hidden" name="business" value={category} />}
        <label className="a-grow">Search<input name="q" type="search" defaultValue={q.q} placeholder="Company, name, email, phone or country" /></label>
        <button className="a-btn">Search</button><Link href={category ? `/admin/customers?business=${category}` : "/admin/customers"} className="a-btn ghost">Clear</Link>
      </form>
      <section className="a-card">
        {rows.length ? <div className="a-scroll"><table>
          <thead><tr><th>Customer</th><th>Contact</th><th>Categories</th><th>Leads</th><th>Orders</th><th>Order value</th><th>Last contact</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.key}>
              <td><b>{r.company || r.name || "-"}</b><br /><span className="a-muted">{[r.company ? r.name : "", r.country].filter(Boolean).join(" · ")}</span></td>
              <td className="a-break">{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : "-"}<br /><span className="a-muted">{r.phone}</span></td>
              <td>{r.categories.map(categoryName).join(", ")}</td>
              <td>{r.lead_id ? <Link href={r.leads > 1 && r.email ? `/admin/leads?q=${encodeURIComponent(r.email)}` : `/admin/leads/${r.lead_id}`}>{r.leads}</Link> : 0}</td>
              <td>{r.order_id ? <Link href={r.orders > 1 && r.email ? `/admin/orders?status=all&q=${encodeURIComponent(r.email)}` : `/admin/orders/${r.order_id}`}>{r.orders}</Link> : 0}</td>
              <td>{r.value ? Object.entries(r.value).map(([c, v]) => money(v, c)).join(" + ") : "-"}</td>
              <td>{fmt(r.last, false)}</td>
            </tr>
          ))}</tbody>
        </table></div> : <p className="a-muted">No customers{q.q ? " match this search" : " yet"}.</p>}
      </section>
    </>
  );
}
