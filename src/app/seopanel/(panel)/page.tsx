import Link from "next/link";
import { requireSeo } from "@/lib/seo/auth";
import { overview, type Row } from "@/lib/seo/overview";
import { getEdits, listRedirects, recentActivity } from "@/lib/seo/store";
import { tone } from "@/lib/seo/types";
import { SLUGS } from "@/config/businesses";
import { categoryName } from "@/lib/categories";
import { EditLink, Hidden, Score } from "@/components/seopanel/ui";
import { BarChart, CardHead, Shortcuts, Switch } from "@/components/admin/dash";
import { personName } from "@/components/admin/Shell";
import Icon from "@/components/admin/icons";
import { Flash, Title, fmt } from "@/components/admin/ui";

const average = (rows: Row[]) => (rows.length ? Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) : 0);
const CHART: [string, string][] = [["Main", "Main"], ["Custom clothing", "Clothing"], ["Leather goods", "Leather"], ["Surgical instruments", "Surgical"], ["Product types", "Types"], ["Products", "Items"], ["Blog", "Blog"]];

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string; view?: string }> }) {
  const user = await requireSeo();
  const q = await searchParams, count = q.view === "pages";
  const [{ rows, global }, redirects, edits, activity] = await Promise.all([overview(), listRedirects(), getEdits(), recentActivity(6)]);
  const score = average(rows);
  const problems = new Map<string, { level: string; paths: string[] }>();
  for (const r of rows) for (const c of r.checks) if (!c.ok) {
    const at = problems.get(c.label) ?? { level: c.level, paths: [] };
    at.paths.push(r.page.path); problems.set(c.label, at);
  }
  const top = [...problems].sort(([, a], [, b]) => (a.level === b.level ? b.paths.length - a.paths.length : a.level === "error" ? -1 : 1)).slice(0, 6);
  const counts: [string, number, string][] = [
    ["Customised pages", rows.filter((r) => r.custom).length, "/seopanel/pages?status=custom"], ["Page links", edits.filter((e) => e.tool === "links").length, "/seopanel/links"],
    ["Active redirects", redirects.filter((r) => r.enabled).length, "/seopanel/redirects"], ["Hidden from search", rows.filter((r) => !r.e.indexable).length, "/seopanel/pages?status=noindex"],
  ];
  return (
    <>
      <Title actions={<div className="d-top"><Link href="/seopanel/analyzer" className="a-btn ghost"><Icon name="search" size={18} />Check a page</Link><Link href="/seopanel/blog/new" className="a-btn"><Icon name="plus" size={18} />New blog post</Link></div>}>Hello, {personName(user.email)}</Title>
      {q.denied && <Flash q={{ error: "Only the owner can open that screen." }} />}
      <Hidden on={global.hideSite} />
      <div className="d-grid">
        <section className="a-card d-who">
          <CardHead title="By category" href="/seopanel/pages" label="Open all pages" />
          <ul className="d-stack">
            {SLUGS.map((slug) => {
              const own = rows.filter((r) => r.page.slug === slug);
              return (
                <li key={slug}><Link href={`/seopanel/pages?q=/${slug}`}>
                  <span className="a-avatar">{slug[0].toUpperCase()}</span>
                  <span><b>{categoryName(slug)}</b><small>{own.length} pages</small></span>
                  <span><b>{average(own)}</b><small>score</small></span>
                </Link></li>
              );
            })}
          </ul>
        </section>

        <section className="a-card d-chartcard">
          <CardHead title={count ? "Pages by section" : "SEO score by section"} note={count ? "How many pages each section has" : "Average out of 100"} href="/seopanel/audit" label="Open the audit">
            <Switch label="Chart" items={[{ href: "/seopanel", text: "Score", on: !count }, { href: "/seopanel?view=pages", text: "Pages", on: count }]} />
          </CardHead>
          <BarChart empty="No pages yet." max={count ? undefined : 100} bars={CHART.map(([section, label]) => { const own = rows.filter((r) => r.page.section === section); return { label, n: count ? own.length : average(own) }; })} />
        </section>

        <section className="a-card d-side">
          <CardHead title="Overall" href="/seopanel/pages?status=work" label="Pages that need work" />
          <p className="d-big"><span>Average SEO score · {rows.length} pages</span><b className={`sp-num ${tone(score)}`}>{score}<small>/100</small></b></p>
          <Shortcuts items={[
            { href: "/seopanel/pages", label: "Page SEO", icon: "page" }, { href: "/seopanel/bulk", label: "Bulk", icon: "queue" },
            { href: "/seopanel/redirects", label: "Redirects", icon: "redirect" }, { href: "/seopanel/media", label: "Media", icon: "image" },
          ]} />
          <ul className="d-counts">{counts.map(([label, n, href]) => <li key={label}><Link href={href}><span>{label}</span><b>{n}</b></Link></li>)}</ul>
        </section>

        <section className="a-card d-main">
          <CardHead title="Pages that need work" note="Lowest scores first" href="/seopanel/pages?status=work" label="Open all pages that need work" />
          <div className="a-scroll"><table><thead><tr><th>Page</th><th>Section</th><th>First thing to fix</th><th>Score</th></tr></thead><tbody>
            {[...rows].sort((a, b) => a.score - b.score).slice(0, 6).map((r) => (
              <tr key={r.page.path}>
                <td><span className="d-name"><span className="a-avatar soft">{r.page.label[0]?.toUpperCase()}</span><span><EditLink path={r.page.path}>{r.page.label}</EditLink><br /><span className="a-muted a-break">{r.page.path}</span></span></span></td>
                <td>{r.page.section}</td><td>{r.checks.find((c) => !c.ok)?.label ?? "Nothing"}</td><td><Score n={r.score} /></td>
              </tr>
            ))}
          </tbody></table></div>
        </section>

        <section className="a-card d-side2">
          <CardHead title="Recent activity" href="/seopanel/activity" label="Open all activity" />
          {activity.length ? <ul className="sp-activity">{activity.map((a) => <li key={a.id}><span className="a-break">{a.action}</span><small>{fmt(a.createdAt)}</small></li>)}</ul> : <p className="a-muted">Nothing has been changed yet.</p>}
        </section>

        <section className="a-card d-foot">
          <CardHead title="Top errors and warnings" href="/seopanel/audit" label="Open the audit" />
          {top.length ? <ul className="sp-problems">{top.map(([label, x]) => (
            <li key={label}><span className={`a-badge ${x.level === "error" ? "hot" : "s-new"}`}>{x.level === "error" ? "Error" : "Warning"}</span>
              <div><b>{label}</b><span className="a-muted">{x.paths.length} page(s), for example <EditLink path={x.paths[0]}>{x.paths[0]}</EditLink></span></div></li>
          ))}</ul> : <p className="a-muted">No problems found.</p>}
        </section>
      </div>
    </>
  );
}
