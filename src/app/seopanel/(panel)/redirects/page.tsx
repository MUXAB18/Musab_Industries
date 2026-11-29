import Link from "next/link";
import { requireSeo } from "@/lib/seo/auth";
import { listRedirects } from "@/lib/seo/store";
import { createRedirect, importRedirects, redirectAction } from "../../actions/technical";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";

const FILTERS = [["", "All"], ["on", "Active"], ["off", "Paused"], ["301", "Permanent (301)"], ["302", "Temporary (302)"]] as const;

export default async function Redirects({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; msg?: string; error?: string }> }) {
  await requireSeo();
  const p = await searchParams, q = p.q ?? "", show = FILTERS.find(([v]) => v === p.show)?.[0] ?? "";
  const all = await listRedirects();
  const match = (v: string, r: (typeof all)[number]) => v === "" || (v === "on" ? r.enabled : v === "off" ? !r.enabled : String(r.code) === v);
  const shown = all.filter((r) => match(show, r) && (!q || `${r.source} ${r.target} ${r.note ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <Title>Redirects</Title>
      <Flash q={p} />
      <div className="a-cols">
        <section className="a-card"><h2>Add a redirect</h2>
          <form action={createRedirect} className="a-form">
            <label>Old address<input name="source" required placeholder="/old-page" /></label>
            <label>New address<input name="target" required placeholder="/leather/products or https://…" /></label>
            <label>Type<select name="code"><option value="301">301: moved for good</option><option value="302">302: moved for a while</option></select></label>
            <label>Note (optional)<input name="note" maxLength={300} /></label>
            <Submit>Add redirect</Submit>
          </form>
          <p className="a-muted">Saving an old address that already has a redirect replaces it.</p>
        </section>
        <section className="a-card"><h2>Import many</h2>
          <form action={importRedirects} className="a-form">
            <label>One per line: old address, new address, 301 or 302, note<textarea name="lines" rows={9} className="sp-code" required placeholder={"/old-wallets /leather/products/category/wallets 301\n/summer-offer /clothing/products 302 Season ended"} /></label>
            <Submit>Import</Submit>
          </form>
        </section>
      </div>
      <nav className="a-tabs small" aria-label="Filter">{FILTERS.map(([v, t]) => <Link key={v} href={`/seopanel/redirects${v ? `?show=${v}` : ""}`} aria-current={show === v ? "page" : undefined}>{t} ({all.filter((r) => match(v, r)).length})</Link>)}</nav>
      <form className="a-card a-filters" key={`${show}-${q}`}>{show && <input type="hidden" name="show" value={show} />}<label className="a-grow">Search<input name="q" type="search" defaultValue={q} placeholder="Address or note" /></label><button className="a-btn">Search</button></form>
      <section className="a-card">
        {shown.length ? <div className="a-scroll"><table><thead><tr><th>From</th><th>To</th><th>Type</th><th>State</th><th>Note</th><th>Actions</th></tr></thead><tbody>
          {shown.map((r) => (
            <tr key={r.id}>
              <td className="a-break">{r.source}</td><td className="a-break">{r.target}</td><td>{r.code}</td><td><span className={`a-badge ${r.enabled ? "s-active" : ""}`}>{r.enabled ? "Active" : "Paused"}</span></td><td>{r.note}</td>
              <td><form action={redirectAction} className="a-row"><input type="hidden" name="id" value={r.id} />
                <Submit className="a-btn ghost" name="intent" value={r.enabled ? "pause" : "enable"}>{r.enabled ? "Pause" : "Enable"}</Submit>
                <Submit className="a-btn danger" name="intent" value="delete" confirm={`Delete the redirect from ${r.source}?`}>Delete</Submit>
              </form></td>
            </tr>
          ))}
        </tbody></table></div> : <p className="a-muted">{all.length ? "No redirects match." : "No redirects yet."}</p>}
      </section>
    </>
  );
}
