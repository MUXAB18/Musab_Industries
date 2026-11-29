import Link from "next/link";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { refreshMetrics } from "@/app/admin/actions/social";
import { socialReport } from "@/lib/social-report";
import { platformLabel } from "@/lib/social-platforms";
import { WEEKDAYS } from "@/lib/social-time";
import { businessName, gate, type Query } from "../data";

const RANGES = [7, 30, 90, 365];
const n = (v: number) => v.toLocaleString("en-GB");

function Groups({ title, rows, name }: { title: string; rows: { label: string; posts: number; impressions: number; engagement: number }[]; name: (l: string) => string }) {
  return (
    <section className="a-card"><h2>{title}</h2>
      {rows.length ? <div className="a-scroll"><table><thead><tr><th>{title.replace("By ", "")}</th><th>Posts</th><th>Views</th><th>Engagements</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.label}><td>{name(r.label)}</td><td>{n(r.posts)}</td><td>{n(r.impressions)}</td><td>{n(r.engagement)}</td></tr>)}</tbody></table></div> : <p className="a-muted">Nothing published in this period.</p>}
    </section>
  );
}

export default async function Results({ searchParams }: { searchParams: Promise<Query & { days?: string }> }) {
  await gate("/automation/results");
  const q = await searchParams, days = RANGES.includes(Number(q.days)) ? Number(q.days) : 30;
  const r = await socialReport(days);
  return (
    <>
      <Title actions={<span className="au-actions-top"><form action={refreshMetrics}><Submit className="a-btn ghost">Refresh numbers</Submit></form><a className="a-btn ghost" href={`/automation/results/export?days=${days}`}>Download CSV</a></span>}>Results</Title>
      <Flash q={q} />
      <nav className="a-tabs" aria-label="Period">{RANGES.map((d) => <Link key={d} href={`/automation/results?days=${d}`} aria-current={d === days ? "page" : undefined}>{d === 365 ? "12 months" : `${d} days`}</Link>)}</nav>
      <section className="a-card">
        <dl className="au-figures">
          {([["Published", r.published], ["Failed", r.failed], ["Waiting to be copied", r.waiting], ["Views", r.impressions], ["Likes", r.likes], ["Comments", r.comments], ["Shares", r.shares], ["Link clicks", r.clicks], ["Enquiries from social", r.enquiries]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{n(v)}</dd></div>)}
        </dl>
        <p className="a-muted">Numbers exist for {r.measured} of {r.published} published post(s). Connected Facebook and Instagram accounts are read every hour: Facebook gives views, clicks, likes, comments and shares; Instagram gives views, likes, comments and shares. Meta can be late with them. Other platforms are entered by hand. Enquiries are leads that arrived from a social source.</p>
      </section>
      <div className="a-cols"><Groups title="By category" rows={r.byBusiness} name={businessName} /><Groups title="By platform" rows={r.byPlatform} name={platformLabel} /></div>
      <div className="a-cols">
        <section className="a-card"><h2>Best posts</h2>
          {r.top.length ? <ul className="a-list">{r.top.map((p) => <li key={p.id}><Link href={`/automation/posts/${p.content_id}`}>{p.title}</Link><span className="a-muted">{platformLabel(p.platform)}</span><em>{n(p.engagement)} engagements · {n(p.impressions ?? 0)} views</em></li>)}</ul> : <p className="a-muted">Enter or refresh numbers to see which posts work.</p>}
        </section>
        <section className="a-card"><h2>Best times so far</h2>
          {r.bestTimes.length ? <><ul className="a-list">{r.bestTimes.map((t) => <li key={`${t.day}-${t.hour}`}><span>{WEEKDAYS[t.day]} {String(t.hour).padStart(2, "0")}:00</span><em>{t.average} engagements on average, {t.n} post(s)</em></li>)}</ul><p className="a-muted">Pakistan time. Treat times with only a few posts as a hint. <Link href="/automation/queue#times">Set posting times</Link></p></> : <p className="a-muted">Appears once published posts have numbers.</p>}
        </section>
      </div>
      <section className="a-card"><h2>Every published post</h2>
        {r.posts.length ? <div className="a-scroll"><table><thead><tr><th>Published</th><th>Post</th><th>Where</th><th>Views</th><th>Engagements</th><th>Enquiries</th></tr></thead>
          <tbody>{r.posts.slice(0, 100).map((p) => <tr key={p.id}><td>{fmt(p.published_at)}</td><td><Link href={`/automation/posts/${p.content_id}`}>{p.title}</Link></td><td>{platformLabel(p.platform)} · {p.account}{p.url && <> · <a href={p.url} target="_blank" rel="noreferrer">view</a></>}</td><td>{p.impressions == null ? "-" : n(p.impressions)}</td><td>{[p.likes, p.comments, p.shares, p.clicks].every((v) => v == null) ? "-" : n(p.engagement)}</td><td>{p.enquiries}</td></tr>)}</tbody></table></div>
          : <p className="a-muted">Nothing published in this period.</p>}
        {r.posts.length > 100 && <p className="a-muted">Showing 100 of {r.posts.length}. The CSV has them all.</p>}
      </section>
    </>
  );
}
