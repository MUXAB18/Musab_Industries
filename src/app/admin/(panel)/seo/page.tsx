import { desc, eq, sql } from "drizzle-orm";
import { db, seoKeywords, seoRankings, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { gscConfigured } from "@/lib/gsc";
import { SLUGS, businesses as config, isSlug } from "@/config/businesses";
import { addKeyword, addRanking, removeKeyword, syncNow } from "../../actions/seo";
import Submit from "@/components/admin/Submit";
import { Flash, Spark, Title } from "@/components/admin/ui";

type Row = { value: string; clicks: number; impressions: number; position: string | null };

export default async function Seo({ searchParams }: { searchParams: Promise<{ business?: string; msg?: string; error?: string }> }) {
  await requireUser();
  const q = await searchParams;
  const only = isSlug(q.business) ? sql`b.slug = ${q.business}` : sql`true`;
  const top = (dimension: string) => db.execute(sql`
    select s.value, sum(s.clicks)::int clicks, sum(s.impressions)::int impressions, round(sum(s.position * s.impressions) / nullif(sum(s.impressions),0), 1) position
    from seo_search_data s join businesses b on b.id = s.business_id
    where s.dimension = ${dimension} and s.date > current_date - 28 and ${only}
    group by s.value order by clicks desc, impressions desc limit 20`).then((r) => r.rows as unknown as Row[]);
  const [keywords, rankings, pages, queries] = await Promise.all([
    db.select({ k: seoKeywords, business: businesses.name, slug: businesses.slug }).from(seoKeywords).innerJoin(businesses, eq(businesses.id, seoKeywords.businessId)).orderBy(businesses.id, seoKeywords.keyword),
    db.select().from(seoRankings).where(sql`${seoRankings.date} > current_date - 90`).orderBy(seoRankings.date),
    top("page"), top("query"),
  ]);
  const shown = keywords.filter((k) => !isSlug(q.business) || k.slug === q.business);
  const table = (title: string, rows: Row[]) => (
    <section className="a-card"><h2>{title} (28 days)</h2>
      {rows.length ? <div className="a-scroll"><table><thead><tr><th>{title.replace("Top ", "")}</th><th>Clicks</th><th>Views</th><th>Position</th></tr></thead><tbody>{rows.map((r) => <tr key={r.value}><td className="a-break">{r.value}</td><td>{r.clicks}</td><td>{r.impressions}</td><td>{r.position ?? "-"}</td></tr>)}</tbody></table></div> : <p className="a-muted">No Search Console data yet.</p>}
    </section>
  );
  return (
    <>
      <Title actions={<form action={syncNow}><Submit className="a-btn ghost">Sync Search Console now</Submit></form>}>SEO</Title>
      <Flash q={q} />
      {!gscConfigured() && <p className="a-flash">Search Console is not connected. Set GOOGLE_SERVICE_ACCOUNT_JSON and GSC_SITE_… in .env.local. You can record positions by hand meanwhile.</p>}
      <form className="a-row"><select name="business" defaultValue={q.business ?? ""} aria-label="Business"><option value="">All businesses</option>{SLUGS.map((s) => <option key={s} value={s}>{config[s].name}</option>)}</select><button className="a-btn ghost">Show</button></form>
      <section className="a-card">
        <h2>Tracked keywords</h2>
        <div className="a-scroll"><table><thead><tr><th>Keyword</th><th>Business</th><th>Position</th><th>90 day trend</th><th>Clicks</th><th>Views</th><th /></tr></thead><tbody>
          {shown.map(({ k, business }) => {
            const r = rankings.filter((x) => x.keywordId === k.id), last = r.at(-1);
            return (
              <tr key={k.id}><td>{k.keyword}{k.targetUrl && <><br /><span className="a-muted a-break">{k.targetUrl}</span></>}</td><td>{business}</td><td>{last?.position ? Number(last.position) : "-"}</td>
                <td><Spark points={r.filter((x) => x.position).map((x) => Number(x.position))} /></td><td>{r.reduce((a, x) => a + (x.clicks ?? 0), 0)}</td><td>{r.reduce((a, x) => a + (x.impressions ?? 0), 0)}</td>
                <td><form action={removeKeyword}><input type="hidden" name="id" value={k.id} /><Submit className="a-btn ghost" confirm={`Stop tracking "${k.keyword}"? Its history is deleted.`}>Remove</Submit></form></td></tr>
            );
          })}
        </tbody></table></div>
        <form action={addKeyword} className="a-row"><label>Business<select name="business">{SLUGS.map((s) => <option key={s} value={s}>{config[s].name}</option>)}</select></label><label>Keyword<input name="keyword" required /></label><label>Target page<input name="targetUrl" placeholder="/products/..." /></label><Submit>Add keyword</Submit></form>
        <form action={addRanking} className="a-row"><label>Record a position for<select name="id">{shown.map(({ k }) => <option key={k.id} value={k.id}>{k.keyword}</option>)}</select></label><label>Position<input name="position" type="number" min={1} step="0.1" required /></label><label>Date<input name="date" type="date" /></label><Submit className="a-btn ghost">Record</Submit></form>
      </section>
      <div className="a-cols">{table("Top pages", pages)}{table("Top queries", queries)}</div>
    </>
  );
}
