import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, leads, businesses, orders } from "@/db";
import { requireUser } from "@/lib/auth";
import { stats } from "@/lib/stats";
import { getFacts } from "@/lib/settings";
import { SLUGS } from "@/config/businesses";
import { categoryName } from "@/lib/categories";
import { money, orderNo } from "@/lib/order-status";
import { isLate } from "@/lib/order-query";
import { Badge, Bars, Flash, Title, fmt } from "@/components/admin/ui";
import { BarChart, CardHead, Notices, Shortcuts, Switch, type Notice } from "@/components/admin/dash";
import Icon from "@/components/admin/icons";
import { personName } from "@/components/admin/Shell";

const monthly = async () => (await db.execute(sql`
  select to_char(m, 'Mon') as label, count(l.id)::int as n
  from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m
  left join leads l on date_trunc('month', l.created_at) = m group by m order by m`)).rows as { label: string; n: number }[];

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string; view?: string }> }) {
  const user = await requireUser();
  const { denied, view } = await searchParams;
  const byMonth = view === "monthly";
  const [s, recent, facts, trades, months, working, [counts]] = await Promise.all([
    stats(),
    db.select({ lead: leads, slug: businesses.slug }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).orderBy(desc(leads.createdAt)).limit(6),
    Promise.all(SLUGS.map(async (x) => ({ slug: x, f: await getFacts(x) }))),
    db.select({
      slug: businesses.slug, total: sql<number>`count(${leads.id})::int`,
      week: sql<number>`count(${leads.id}) filter (where ${leads.createdAt} > now() - interval '7 days')::int`,
    }).from(businesses).leftJoin(leads, eq(leads.businessId, businesses.id)).groupBy(businesses.slug),
    byMonth ? monthly() : null,
    db.select({ o: orders, slug: businesses.slug }).from(orders).leftJoin(businesses, eq(businesses.id, orders.businessId))
      .where(sql`${orders.status} not in ('delivered','cancelled')`).orderBy(sql`${orders.dueDate} asc nulls last`, desc(orders.id)).limit(6),
    db.select({ open: sql<number>`count(*) filter (where ${orders.status} not in ('delivered','cancelled'))::int`, late: sql<number>`count(*) filter (where ${isLate})::int` }).from(orders),
  ]);
  const placeholder = facts.filter((x) => x.f.email.endsWith(".example")).map((x) => categoryName(x.slug));
  const warnings: Notice[] = [
    ...(counts.late ? [{ text: `${counts.late} order(s) are past their due date.`, bad: true, href: "/admin/orders?status=late" }] : []),
    ...(placeholder.length ? [{ text: `Placeholder contact email on: ${placeholder.join(", ")}.`, bad: true, href: "/admin/settings" }] : []),
    ...(s.stale ? [{ text: `${s.stale} lead(s) have gone stale with no reply for 30 days.`, href: "/admin/leads?status=stale" }] : []),
  ];
  const change = s.prev_week ? Math.round(((s.week - s.prev_week) / s.prev_week) * 100) : null;
  const today = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", weekday: "short", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return (
    <>
      <Title actions={<div className="d-top"><span className="d-pill"><Icon name="calendar" size={18} />{today}</span><Link href="/admin/orders/new" className="a-btn ghost"><Icon name="box" size={18} />New order</Link><Link href="/admin/leads/new" className="a-btn"><Icon name="addperson" size={18} />Add lead</Link></div>}>Hello, {personName(user.email)}</Title>
      {denied && <Flash q={{ error: "Only the owner can open that page." }} />}
      <Notices items={warnings} />
      <div className="d-grid">
        <section className="a-card d-who">
          <CardHead title="Leads by category" href="/admin/leads" label="Open all leads" />
          <ul className="d-stack">
            {SLUGS.map((slug) => {
              const t = trades.find((x) => x.slug === slug);
              return (
                <li key={slug}>
                  <Link href={`/admin/leads?business=${slug}`}>
                    <span className="a-avatar">{slug[0].toUpperCase()}</span>
                    <span><b>{categoryName(slug)}</b><small>{t?.total ?? 0} {t?.total === 1 ? "lead" : "leads"}</small></span>
                    <span><b>+{t?.week ?? 0}</b><small>this week</small></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="a-card d-chartcard">
          <CardHead title="New leads" note={byMonth ? "Last 6 months" : "Last 8 weeks, by week start"} href="/admin/leads" label="Open all leads">
            <Switch label="Chart period" items={[{ href: "/admin", text: "Weekly", on: !byMonth }, { href: "/admin?view=monthly", text: "Monthly", on: byMonth }]} />
          </CardHead>
          <BarChart bars={months ?? s.weekly.map((w) => ({ label: w.week, n: w.n }))} empty="No leads in this period yet." />
        </section>

        <section className="a-card d-side">
          <CardHead title="Sales" href="/admin/pipeline" label="Open the lead board" />
          <p className="d-big"><span>Open leads</span><b>{s.total - s.closed}</b></p>
          <Shortcuts items={[
            { href: "/admin/leads?status=new", label: `New ${s.fresh}`, icon: "addperson" }, { href: "/admin/leads?hot=1", label: `Hot ${s.hot}`, icon: "flame" },
            { href: "/admin/orders", label: `Orders ${counts.open}`, icon: "box" }, { href: "/admin/customers", label: "Customers", icon: "people" },
          ]} />
          <div className="d-meter">
            <p><span>Conversion rate</span><b>{s.conversion}%</b></p>
            <i><b style={{ width: `${s.conversion}%` }} /></i>
            <small>{s.won} won out of {s.total} {s.total === 1 ? "lead" : "leads"}</small>
          </div>
          <Link href="/admin/leads" className="d-strip">
            <b>{s.week}</b><span>this week</span>
            {change === null ? <em>{s.prev_week} last week</em> : <em className={change < 0 ? "down" : "up"}><Icon name={change < 0 ? "fall" : "up"} size={16} />{Math.abs(change)}% on last week</em>}
          </Link>
        </section>

        <section className="a-card d-main">
          <CardHead title="Latest leads" note="The newest quote requests" href="/admin/leads" label="Open all leads" />
          {recent.length ? <div className="a-scroll"><table><thead><tr><th>Company</th><th>Received</th><th>Category</th><th>Score</th><th>Status</th></tr></thead><tbody>
            {recent.map(({ lead, slug }) => {
              const name = lead.company || lead.contactName || `Lead ${lead.id}`;
              return (
                <tr key={lead.id}>
                  <td><span className="d-name"><span className="a-avatar soft">{name[0]?.toUpperCase()}</span><Link href={`/admin/leads/${lead.id}`}>{name}</Link></span></td>
                  <td>{fmt(lead.createdAt)}</td><td>{categoryName(slug)}</td>
                  <td className={lead.isHot ? "a-hot" : ""}>{lead.score}{lead.isHot ? " hot" : ""}</td><td><Badge status={lead.status} /></td>
                </tr>
              );
            })}
          </tbody></table></div> : <p className="a-muted">No leads yet. They appear here when a buyer sends a quote request.</p>}
        </section>

        <section className="a-card d-side2"><CardHead title="Leads by source" /><Bars rows={s.sources.map((x) => ({ label: x.source, n: x.n }))} /></section>

        <section className="a-card d-foot">
          <CardHead title="Orders in progress" note="Soonest due first" href="/admin/orders" label="Open all orders" />
          {working.length ? <div className="a-scroll"><table><thead><tr><th>Order</th><th>Buyer</th><th>Category</th><th>Stage</th><th>Total</th><th>Due</th></tr></thead><tbody>
            {working.map(({ o, slug }) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`}>{orderNo(o.id)}</Link></td><td>{o.company || o.customerName}</td><td>{categoryName(slug)}</td><td><Badge status={o.status} /></td><td>{money(o.totalAmount, o.currency)}</td><td>{o.dueDate ?? "-"}</td></tr>)}
          </tbody></table></div> : <p className="a-muted">No orders in progress. Mark a lead Won, or <Link href="/admin/orders/new">create an order</Link>.</p>}
        </section>

      </div>
    </>
  );
}
