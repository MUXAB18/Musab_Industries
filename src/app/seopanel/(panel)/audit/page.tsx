import { requireSeo } from "@/lib/seo/auth";
import { audit } from "@/lib/seo/audit";
import { mainUrl } from "@/config/businesses";
import { getGlobal } from "@/lib/seo/store";
import { EditLink, Hidden } from "@/components/seopanel/ui";
import { Title } from "@/components/admin/ui";

export default async function Audit() {
  await requireSeo();
  const [groups, g] = await Promise.all([audit(), getGlobal()]);
  const site = encodeURIComponent(mainUrl()), map = encodeURIComponent(`${mainUrl()}/sitemap.xml`);
  const tools: [string, string][] = [
    ["Google Search Console", "https://search.google.com/search-console"], ["PageSpeed (includes the mobile check)", `https://pagespeed.web.dev/analysis?url=${site}&form_factor=mobile`],
    ["Rich Results Test", `https://search.google.com/test/rich-results?url=${site}`], ["Schema validator", `https://validator.schema.org/#url=${site}`], ["Bing Webmaster Tools", `https://www.bing.com/webmasters/about?sitemap=${map}`],
  ];
  const total = groups.filter((x) => x.level !== "info").reduce((a, x) => a + x.items.length, 0);
  return (
    <>
      <Title>SEO Audit</Title>
      <Hidden on={g.hideSite} />
      <p className="a-muted">{total ? `${total} thing(s) to look at.` : "No errors or warnings found."} Checked from your saved settings just now.</p>
      <section className="a-card"><h2>Outside tools</h2><ul className="sp-quick">{tools.map(([name, href]) => <li key={name}><a href={href} target="_blank" rel="noreferrer">{name}</a></li>)}</ul><p className="a-muted">These need the website to be online.</p></section>
      {groups.map((x) => (
        <details key={x.title} className="a-card" open={x.level === "error" && x.items.length > 0}>
          <summary>{x.title} <span className={`a-badge ${!x.items.length ? "s-active" : x.level === "error" ? "hot" : x.level === "warn" ? "s-new" : ""}`}>{x.items.length}</span></summary>
          <p className="a-muted">{x.help}</p>
          {x.items.length > 0 ? <ul className="a-list">{x.items.map((i, k) => <li key={k}>{i.path ? <EditLink path={i.path}>{i.where}</EditLink> : <b>{i.where}</b>}<span className="a-break">{i.note}</span></li>)}</ul> : <p>Nothing found.</p>}
        </details>
      ))}
    </>
  );
}
