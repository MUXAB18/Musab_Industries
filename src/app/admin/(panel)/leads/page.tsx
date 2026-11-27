import Link from "next/link";
import { and, desc, eq, gte, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, leads, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { STATUSES, STATUS_LABELS } from "@/lib/leads";
import { SLUGS, businesses as config } from "@/config/businesses";
import { Badge, Flash, Title, fmt } from "@/components/admin/ui";

type Q = { business?: string; country?: string; status?: string; score?: string; hot?: string; q?: string; page?: string; msg?: string; error?: string };
const SIZE = 50;

export default async function Leads({ searchParams }: { searchParams: Promise<Q> }) {
  await requireUser();
  const q = await searchParams;
  const where: SQL[] = [];
  if (q.business) where.push(eq(businesses.slug, q.business));
  if (q.country) where.push(eq(leads.country, q.country));
  if (q.status) where.push(eq(leads.status, q.status));
  if (Number(q.score)) where.push(gte(leads.score, Number(q.score)));
  if (q.hot) where.push(eq(leads.isHot, true), sql`${leads.status} not in ('won','lost')`);
  if (q.q) { const like = `%${q.q.replace(/[%_\\]/g, "\\$&")}%`; where.push(or(ilike(leads.company, like), ilike(leads.contactName, like), ilike(leads.email, like))!); }
  const page = Math.max(1, Number(q.page) || 1);
  const [rows, countries, [total]] = await Promise.all([
    db.select({ lead: leads, business: businesses.name }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).where(and(...where)).orderBy(desc(leads.createdAt)).limit(SIZE).offset((page - 1) * SIZE),
    db.selectDistinct({ c: leads.country }).from(leads).where(sql`${leads.country} is not null`).orderBy(leads.country),
    db.select({ n: sql<number>`count(*)::int` }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).where(and(...where)),
  ]);
  const link = (p: number) => { const s = new URLSearchParams(Object.entries(q).filter(([k, v]) => v && k !== "page" && k !== "msg" && k !== "error") as [string, string][]); s.set("page", String(p)); return `/admin/leads?${s}`; };
  return (
    <>
      <Title>Leads ({total.n})</Title>
      <Flash q={q} />
      <form className="a-card a-filters">
        <label>Search<input name="q" defaultValue={q.q} placeholder="Company, name or email" /></label>
        <label>Business<select name="business" defaultValue={q.business ?? ""}><option value="">All</option>{SLUGS.map((s) => <option key={s} value={s}>{config[s].name}</option>)}</select></label>
        <label>Country<select name="country" defaultValue={q.country ?? ""}><option value="">All</option>{countries.map(({ c }) => <option key={c}>{c}</option>)}</select></label>
        <label>Status<select name="status" defaultValue={q.status ?? ""}><option value="">All</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select></label>
        <label>Minimum score<input name="score" type="number" min={0} defaultValue={q.score} /></label>
        <label className="a-check"><input type="checkbox" name="hot" value="1" defaultChecked={!!q.hot} /> Open hot only</label>
        <button className="a-btn">Filter</button><Link href="/admin/leads" className="a-btn ghost">Clear</Link>
      </form>
      <section className="a-card">
        {rows.length ? <div className="a-scroll"><table><thead><tr><th>Received</th><th>Buyer</th><th>Business</th><th>Request</th><th>Source</th><th>Score</th><th>Status</th></tr></thead><tbody>
          {rows.map(({ lead, business }) => (
            <tr key={lead.id}>
              <td>{fmt(lead.createdAt)}</td>
              <td><Link href={`/admin/leads/${lead.id}`}>{lead.company || lead.contactName}</Link><br /><span className="a-muted">{[lead.country, lead.freeEmail ? "free email" : ""].filter(Boolean).join(" · ")}</span></td>
              <td>{business}</td>
              <td>{lead.productInterest || "-"}<br /><span className="a-muted">{lead.quantity ? `${lead.quantity.toLocaleString("en-GB")} pcs` : ""}</span></td>
              <td>{lead.source}</td>
              <td className={lead.isHot ? "a-hot" : ""}>{lead.score}{lead.isHot ? " hot" : ""}</td>
              <td><Badge status={lead.status} /></td>
            </tr>
          ))}
        </tbody></table></div> : <p className="a-muted">No leads match.</p>}
        {total.n > SIZE && <div className="a-row">{page > 1 && <Link className="a-btn ghost" href={link(page - 1)}>Newer</Link>}{page * SIZE < total.n && <Link className="a-btn ghost" href={link(page + 1)}>Older</Link>}</div>}
      </section>
    </>
  );
}
