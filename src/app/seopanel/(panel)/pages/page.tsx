import Link from "next/link";
import { requireSeo } from "@/lib/seo/auth";
import { overview } from "@/lib/seo/overview";
import { SECTIONS } from "@/lib/seo/pages";
import { EditLink, Score } from "@/components/seopanel/ui";
import { Title } from "@/components/admin/ui";

const STATUS: [string, string][] = [["", "All pages"], ["custom", "Customised"], ["default", "Built-in values"], ["noindex", "Hidden from search"], ["work", "Needs work"]];

export default async function Pages({ searchParams }: { searchParams: Promise<{ q?: string; section?: string; status?: string }> }) {
  await requireSeo();
  const { q = "", section = "", status = "" } = await searchParams;
  const { rows } = await overview();
  const found = rows.filter((r) =>
    (!section || r.page.section === section) && (!q || `${r.page.label} ${r.page.path} ${r.e.title}`.toLowerCase().includes(q.toLowerCase())) &&
    (status === "custom" ? r.custom : status === "default" ? !r.custom : status === "noindex" ? !r.e.indexable : status === "work" ? r.score < 80 : true));
  if (status === "work") found.sort((a, b) => a.score - b.score);
  return (
    <>
      <Title actions={<Link href="/seopanel/bulk" className="a-btn ghost">Edit titles in bulk</Link>}>Page SEO</Title>
      <form className="a-card a-filters" key={`${q}-${section}-${status}`}>
        <label className="a-grow">Search<input name="q" type="search" defaultValue={q} placeholder="Page name, address or title" /></label>
        <label>Section<select name="section" defaultValue={section}><option value="">All sections</option>{SECTIONS.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Status<select name="status" defaultValue={status}>{STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        <button className="a-btn">Show</button><Link href="/seopanel/pages" className="a-btn ghost">Clear</Link>
      </form>
      <section className="a-card">
        <p className="a-muted">{found.length} of {rows.length} pages</p>
        <div className="a-scroll"><table><thead><tr><th>Score</th><th>Page</th><th>Section</th><th>Title in search</th><th>Status</th></tr></thead><tbody>
          {found.map((r) => (
            <tr key={r.page.path}>
              <td><Score n={r.score} /></td>
              <td><EditLink path={r.page.path}>{r.page.label}</EditLink><br /><span className="a-muted a-break">{r.page.path}</span></td>
              <td>{r.page.section}</td><td>{r.e.title}</td>
              <td>{!r.e.indexable ? <span className="a-badge hot">Hidden</span> : r.custom ? <span className="a-badge s-active">Customised</span> : <span className="a-badge">Built-in</span>}</td>
            </tr>
          ))}
        </tbody></table></div>
        {!found.length && <p className="a-muted">No pages match.</p>}
      </section>
    </>
  );
}
