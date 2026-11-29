import { requireSeo } from "@/lib/seo/auth";
import { allPages } from "@/lib/seo/pages";
import { analyze } from "@/lib/seo/analyze";
import { getPageSeo } from "@/lib/seo/store";
import { errText } from "@/lib/log";
import { EditLink } from "@/components/seopanel/ui";
import { Title } from "@/components/admin/ui";

const Row = ({ k, v, bad = false }: { k: string; v: React.ReactNode; bad?: boolean }) => <div><dt>{k}</dt><dd className={bad ? "a-hot" : ""}>{v || "Not set"}</dd></div>;
const Names = ({ list, empty }: { list: string[]; empty: string }) => (list.length ? <ul className="a-plain a-break">{list.slice(0, 40).map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="a-muted">{empty}</p>);

export default async function Analyzer({ searchParams }: { searchParams: Promise<{ path?: string; keyword?: string }> }) {
  await requireSeo();
  const q = await searchParams, path = q.path?.trim() ?? "";
  const pages = await allPages(), known = pages.some((p) => p.path === path);
  const keyword = q.keyword ?? (path && known ? (await getPageSeo(path)).focus : "");
  let r: Awaited<ReturnType<typeof analyze>> | null = null, error = "";
  if (path) { try { r = await analyze(path, keyword); } catch (e) { error = errText(e); } }
  return (
    <>
      <Title>Page Analyzer</Title>
      <form className="a-card a-filters" key={`${path}-${keyword}`}>
        <label className="a-grow">Page address on this website<input name="path" defaultValue={path} list="pages" required placeholder="/leather/products" /></label>
        <datalist id="pages">{pages.map((p) => <option key={p.path} value={p.path}>{p.label}</option>)}</datalist>
        <label className="a-grow">Keyword to check<input name="keyword" defaultValue={keyword} placeholder="Optional" /></label>
        <button className="a-btn">Analyze</button>
      </form>
      {error && <p className="a-flash bad" role="alert">{error}</p>}
      {r && (
        <>
          {known && <p><EditLink path={r.path}>Edit the SEO of this page</EditLink></p>}
          {r.status !== 200 ? <p className="a-flash bad">The page answered with status {r.status}{r.location ? ` and redirects to ${r.location}` : ""}.</p> : (
            <>
              <ul className="a-sums">
                {([["HTTP status", r.status], ["Load time", `${r.ms} ms`], ["Words", r.words], ["Pictures without alt", r.noAlt.length], ["Internal links", r.links.internal], ["External links", r.links.external]] as const).map(([k, v]) => <li key={k}><div><span>{k}</span><b>{v}</b></div></li>)}
              </ul>
              <div className="a-cols">
                <section className="a-card"><h2>Head</h2><dl className="a-dl">
                  <Row k={`Title (${r.title.length})`} v={r.title} bad={!r.title} /><Row k={`Description (${r.description.length})`} v={r.description} bad={!r.description} />
                  <Row k="Canonical" v={r.canonical} bad={!r.canonical} /><Row k="Robots" v={r.robots} bad={/noindex/.test(r.robots)} /><Row k="Language" v={r.lang} bad={!r.lang} /><Row k="Viewport" v={r.viewport} bad={!r.viewport} />
                </dl></section>
                <section className="a-card"><h2>Headings</h2>
                  <h3>H1 ({r.h1.length})</h3><Names list={r.h1} empty="No main heading." />
                  <h3>H2 ({r.h2.length})</h3><Names list={r.h2} empty="None." />
                  <h3>H3 ({r.h3.length})</h3><Names list={r.h3} empty="None." />
                </section>
                <section className="a-card"><h2>Keyword</h2>
                  {r.keyword ? <>
                    <p>“{r.keyword.word}” appears {r.keyword.times} time(s), {r.keyword.density}% of the words.</p>
                    <ul className="sp-checks">{r.keyword.places.map((p) => <li key={p.place} className={p.found ? "" : "warn"}><i aria-hidden="true" /><span>{p.place}: {p.found ? "yes" : "no"}</span></li>)}</ul>
                  </> : <p className="a-muted">Enter a keyword to see where it is placed.</p>}
                  <h3>Most used words</h3><p className="a-muted">{r.top.map(([w, n]) => `${w} (${n})`).join(", ")}</p>
                </section>
                <section className="a-card"><h2>Links</h2>
                  <p className="a-muted">{r.checked} internal address(es) checked (first 25). {r.links.nofollow} link(s) are nofollow.</p>
                  <h3>Broken ({r.broken.length})</h3><Names list={r.broken.map((b) => `${b.path} (${b.status || "no answer"})`)} empty="No broken links found." />
                  <h3>Redirected ({r.redirected.length})</h3><Names list={r.redirected.map((b) => `${b.path} (${b.status})`)} empty="None." />
                  <h3>Pictures without alt</h3><Names list={r.noAlt} empty="Every picture has an alt attribute." />
                </section>
                <section className="a-card"><h2>Open Graph</h2><dl className="a-dl">{r.og.map(([k, v], i) => <Row key={i} k={k} v={v} />)}</dl>{!r.og.length && <p className="a-muted">None.</p>}</section>
                <section className="a-card"><h2>Twitter card</h2><dl className="a-dl">{r.twitter.map(([k, v], i) => <Row key={i} k={k} v={v} />)}</dl>{!r.twitter.length && <p className="a-muted">None.</p>}
                  <h2>Schema types</h2><p>{[...new Set(r.schema)].join(", ") || "None."}</p>{r.badJson > 0 && <p className="a-flash bad">{r.badJson} structured data block(s) are not valid JSON.</p>}
                </section>
              </div>
              <p className="a-muted">The analyzer reads the page source. Changes from the Content Manager, Text Editor and Page Links are added in the browser and do not appear here.</p>
            </>
          )}
        </>
      )}
    </>
  );
}
