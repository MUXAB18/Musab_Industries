import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, leads, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { STATUSES, STATUS_LABELS } from "@/lib/leads";
import { categoryName, pickCategory } from "@/lib/categories";
import { inCategory, inStage, leadFilters, queryString, type LeadQuery } from "@/lib/lead-query";
import { bulkStatus } from "../../actions/leads";
import CategoryTabs from "@/components/admin/CategoryTabs";
import LeadViews from "@/components/admin/LeadViews";
import Icon from "@/components/admin/icons";
import Submit from "@/components/admin/Submit";
import { Badge, Flash, Title, fmt } from "@/components/admin/ui";

const SIZE = 50;

export default async function Leads({ searchParams }: { searchParams: Promise<LeadQuery> }) {
  await requireUser();
  const raw = await searchParams;
  const category = pickCategory(raw.business), q = { ...raw, business: category ?? undefined };
  const filters = leadFilters(q);
  const page = Math.max(1, Number(q.page) || 1);
  const joined = () => db.select({ n: sql<number>`count(*)::int`, slug: businesses.slug, status: leads.status }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId));
  const [rows, countries, grid] = await Promise.all([
    db.select({ lead: leads, slug: businesses.slug }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId))
      .where(and(...filters, inCategory(q), inStage(q))).orderBy(desc(leads.createdAt), desc(leads.id)).limit(SIZE).offset((page - 1) * SIZE),
    db.selectDistinct({ c: leads.country }).from(leads).where(sql`${leads.country} is not null`).orderBy(leads.country),
    joined().where(and(...filters)).groupBy(businesses.slug, leads.status),
  ]);
  const sum = (list: typeof grid) => list.reduce((a, r) => a + r.n, 0);
  const inView = grid.filter((r) => !category || r.slug === category);
  const total = sum(inView.filter((r) => !q.status || r.status === q.status));
  const categoryCounts = Object.fromEntries(grid.map((r) => [r.slug, sum(grid.filter((x) => x.slug === r.slug && (!q.status || x.status === q.status)))]));
  const link = (change: Record<string, string | undefined>) => `/admin/leads?${queryString(q, { page: undefined, ...change })}`;
  const here = `/admin/leads?${queryString(q)}`;
  const more = !!(q.country || q.score || q.hot);
  return (
    <>
      <Title actions={<div className="d-top"><LeadViews current="list" business={category} /><a href={`/admin/leads/export?${queryString(q, { page: undefined })}`} className="a-btn ghost"><Icon name="download" size={18} />Download</a><Link href={`/admin/leads/new${category ? `?business=${category}` : ""}`} className="a-btn"><Icon name="plus" size={18} />Add lead</Link></div>}>{category ? `${categoryName(category)} leads` : "All leads"}</Title>
      <Flash q={q} />
      <CategoryTabs path="/admin/leads" current={category} extra={{ status: q.status, q: q.q, country: q.country, score: q.score, hot: q.hot }} counts={categoryCounts} />
      <nav className="a-tabs small" aria-label="Stage">
        <Link href={link({ status: undefined })} aria-current={!q.status ? "page" : undefined}>Every stage ({sum(inView)})</Link>
        {STATUSES.map((s) => <Link key={s} href={link({ status: s })} aria-current={q.status === s ? "page" : undefined}>{STATUS_LABELS[s]} ({sum(inView.filter((r) => r.status === s))})</Link>)}
      </nav>
      <form className="a-card a-filters" key={queryString(q)}>
        {category && <input type="hidden" name="business" value={category} />}
        {q.status && <input type="hidden" name="status" value={q.status} />}
        <label className="a-grow">Search<input name="q" type="search" defaultValue={q.q} placeholder="Company, name, email or phone" /></label>
        <details open={more}><summary>More filters</summary>
          <div className="a-row">
            <label>Country<select name="country" defaultValue={q.country ?? ""}><option value="">All</option>{countries.map(({ c }) => <option key={c}>{c}</option>)}</select></label>
            <label>Minimum score<input name="score" type="number" min={0} defaultValue={q.score} /></label>
            <label className="a-check"><input type="checkbox" name="hot" value="1" defaultChecked={!!q.hot} /> Open hot leads only</label>
          </div>
        </details>
        <button className="a-btn">Search</button><Link href={category ? `/admin/leads?business=${category}` : "/admin/leads"} className="a-btn ghost">Clear</Link>
      </form>
      <section className="a-card">
        {rows.length ? (
          <form action={bulkStatus} className="a-form">
            <input type="hidden" name="back" value={here} />
            <div className="a-scroll"><table>
              <thead><tr><th><span className="sr">Tick</span></th><th>Buyer</th><th>Category</th><th>Wants</th><th>Received</th><th>Score</th><th>Stage</th></tr></thead>
              <tbody>{rows.map(({ lead, slug }) => {
                const name = lead.company || lead.contactName || `Lead ${lead.id}`;
                return (
                  <tr key={lead.id}>
                    <td><input type="checkbox" name="lead" value={lead.id} aria-label={`Tick ${name}`} /></td>
                    <td><Link href={`/admin/leads/${lead.id}`}>{name}</Link><br /><span className="a-muted">{[lead.contactName !== name ? lead.contactName : "", lead.country, lead.source].filter(Boolean).join(" · ")}</span></td>
                    <td>{categoryName(slug)}</td>
                    <td>{lead.productInterest || "-"}<br /><span className="a-muted">{lead.quantity ? `${lead.quantity.toLocaleString("en-GB")} pcs` : ""}</span></td>
                    <td>{fmt(lead.createdAt)}</td>
                    <td className={lead.isHot ? "a-hot" : ""}>{lead.score}{lead.isHot ? " hot" : ""}</td>
                    <td><Badge status={lead.status} /></td>
                  </tr>
                );
              })}</tbody>
            </table></div>
            <div className="a-row a-bulk">
              <label>Move the ticked leads to<select name="status" defaultValue=""><option value="" disabled>Choose a stage</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select></label>
              <Submit className="a-btn ghost" confirm="Move the ticked leads? Moving to Won creates an order for each.">Move</Submit>
            </div>
          </form>
        ) : <p className="a-muted">No leads here{q.q || more ? " for this search" : " yet"}. Website enquiries appear by themselves. <Link href="/admin/leads/new">Add one by hand</Link>.</p>}
        {total > SIZE && <div className="a-row">{page > 1 && <Link className="a-btn ghost" href={link({ page: String(page - 1) })}>Newer</Link>}{page * SIZE < total && <Link className="a-btn ghost" href={link({ page: String(page + 1) })}>Older</Link>}</div>}
      </section>
    </>
  );
}
