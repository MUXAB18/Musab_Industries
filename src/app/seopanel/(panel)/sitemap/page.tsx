import { requireSeo } from "@/lib/seo/auth";
import { sitemapEntries } from "@/lib/seo/sitemap";
import { getGlobal } from "@/lib/seo/store";
import { allPageSeo } from "@/lib/seo/store";
import { FREQUENCIES } from "@/lib/seo/types";
import { saveSitemap } from "../../actions/technical";
import { EditLink, Hidden } from "@/components/seopanel/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";

export default async function Sitemap({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireSeo();
  const [entries, saved, g] = await Promise.all([sitemapEntries(), allPageSeo(), getGlobal()]);
  return (
    <>
      <Title actions={<a href="/sitemap.xml" target="_blank" rel="noreferrer" className="a-btn ghost">Open sitemap.xml</a>}>Sitemap</Title>
      <Flash q={await searchParams} />
      <Hidden on={g.hideSite} />
      <p className="a-muted">{entries.filter((e) => e.included).length} of {entries.length} pages are in the sitemap.</p>
      <form action={saveSitemap} className="a-card" key={JSON.stringify(entries.map((e) => [e.excluded, e.priority, e.changeFrequency]))}>
        <div className="a-scroll"><table><thead><tr><th>Include</th><th>Page</th><th>In the file now</th><th>Priority</th><th>Change frequency</th></tr></thead><tbody>
          {entries.map((e) => {
            const s = saved.get(e.path)?.sitemap;
            return (
              <tr key={e.path}>
                <td><input type="hidden" name="page" value={e.path} /><input type="checkbox" name={`in:${e.path}`} defaultChecked={!e.excluded} aria-label={`Include ${e.label}`} /></td>
                <td><EditLink path={e.path}>{e.label}</EditLink><br /><span className="a-muted a-break">{e.path}</span></td>
                <td>{e.included ? <span className="a-badge s-active">Yes</span> : <span className="a-badge">{e.reason}</span>}</td>
                <td><select name={`priority:${e.path}`} defaultValue={s?.priority ?? ""} aria-label={`Priority of ${e.label}`}><option value="">Auto ({e.priority.toFixed(1)})</option>{["1.0", "0.9", "0.8", "0.7", "0.6", "0.5", "0.4", "0.3", "0.2", "0.1"].map((v) => <option key={v}>{v}</option>)}</select></td>
                <td><select name={`frequency:${e.path}`} defaultValue={s?.frequency ?? ""} aria-label={`Change frequency of ${e.label}`}><option value="">Auto (monthly)</option>{FREQUENCIES.map((v) => <option key={v}>{v}</option>)}</select></td>
              </tr>
            );
          })}
        </tbody></table></div>
        <div className="sp-save"><p>Press save to apply your choices.</p><Submit>Save sitemap</Submit></div>
      </form>
    </>
  );
}
