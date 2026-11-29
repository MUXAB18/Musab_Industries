import { requireSeo } from "@/lib/seo/auth";
import { getGlobal, getRobots } from "@/lib/seo/store";
import { BUILT_IN, robotsRules } from "@/lib/seo/robots";
import { mainUrl } from "@/config/businesses";
import { saveRobots } from "../../actions/technical";
import { Hidden } from "@/components/seopanel/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";

export default async function RobotsTxt({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireSeo();
  const [r, g, built] = await Promise.all([getRobots(), getGlobal(), robotsRules()]);
  const lines = (v: string | string[] | undefined, k: string) => (v === undefined ? [] : [v].flat().map((x) => `${k}: ${x}`));
  const view = [...built.rules.map((x) => [`User-Agent: ${x.userAgent}`, ...lines("allow" in x ? x.allow : undefined, "Allow"), ...lines(x.disallow, "Disallow")].join("\n")), built.hidden ? "" : `Sitemap: ${mainUrl()}/sitemap.xml`].join("\n\n");
  const bots = [...r.bots, { agent: "", allow: "", disallow: "" }, { agent: "", allow: "", disallow: "" }];
  return (
    <>
      <Title actions={<a href="/robots.txt" target="_blank" rel="noreferrer" className="a-btn ghost">Open robots.txt</a>}>Robots.txt</Title>
      <Flash q={await searchParams} />
      <Hidden on={g.hideSite} />
      <div className="sp-split">
        <form action={saveRobots} className="a-card a-form" key={JSON.stringify(r)}>
          <h2>Rules for every crawler</h2>
          <div className="a-row">
            <label>Extra Allow paths, one per line<textarea name="allow" rows={4} className="sp-code" defaultValue={r.allow.join("\n")} /></label>
            <label>Extra Disallow paths, one per line<textarea name="disallow" rows={4} className="sp-code" defaultValue={r.disallow.join("\n")} /></label>
          </div>
          <h2>Rules for one crawler</h2>
          {bots.map((b, i) => (
            <fieldset key={i} className="a-set"><legend>{b.agent || "New crawler rule"}</legend>
              <label>Crawler name<input name="agent" defaultValue={b.agent} placeholder="For example GPTBot" /></label>
              <div className="a-row"><label>Allow<textarea name="botAllow" rows={2} className="sp-code" defaultValue={b.allow} /></label><label>Disallow<textarea name="botDisallow" rows={2} className="sp-code" defaultValue={b.disallow} placeholder="/ blocks the whole site" /></label></div>
            </fieldset>
          ))}
          <p className="a-muted">Empty a crawler name to remove its rule. Save to get more empty rules.</p>
          <Submit>Save robots.txt</Submit>
        </form>
        <div className="sp-aside">
          <section className="a-card"><h2>Live file</h2><pre className="a-pre">{view}</pre></section>
          <section className="a-card"><h2>Always blocked</h2><ul className="a-plain">{BUILT_IN.map((b) => <li key={b}><code>{b}</code></li>)}</ul><p className="a-muted">Private areas cannot be opened to crawlers from here.</p></section>
        </div>
      </div>
    </>
  );
}
