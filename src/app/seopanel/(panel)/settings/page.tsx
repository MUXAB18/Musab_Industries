import { requireSeo } from "@/lib/seo/auth";
import { getGlobal } from "@/lib/seo/store";
import { BUSINESS_FIELDS, NETWORKS } from "@/lib/seo/site-types";
import { ROOT } from "@/lib/seo/pages";
import { saveGlobal } from "../../actions/site";
import ActionForm from "@/components/admin/ActionForm";
import { Hidden } from "@/components/seopanel/ui";
import { Flash, Title } from "@/components/admin/ui";

const NAMES: Record<(typeof NETWORKS)[number], string> = { instagram: "Instagram", facebook: "Facebook", linkedin: "LinkedIn", x: "X", youtube: "YouTube", pinterest: "Pinterest", tiktok: "TikTok" };

export default async function GlobalSettings({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireSeo("owner");
  const g = await getGlobal();
  const field = (name: string, label: string, value: string, placeholder = "") => <label key={name}>{label}<input name={name} defaultValue={value} placeholder={placeholder} /></label>;
  return (
    <>
      <Title>Global Settings</Title>
      <Flash q={await searchParams} />
      <Hidden on={g.hideSite} />
      <ActionForm action={saveGlobal} submit="Save settings" key={JSON.stringify(g)}>
        <section className="a-card"><h2>Site defaults</h2>
          <div className="a-row">{field("siteName", "Site name", g.siteName, "Musab Industries")}{field("titleTemplate", "Title template (%s is the page title)", g.titleTemplate, "%s | Musab Industries")}</div>
          <div className="a-row">{field("xHandle", "X handle", g.xHandle, "@yourname")}{field("shareImage", "Default share picture address", g.shareImage)}</div>
          {field("title", "Default title (front page)", g.title, ROOT.title)}
          <label>Default description (front page)<textarea name="description" rows={2} defaultValue={g.description} placeholder={ROOT.description} /></label>
          {field("keywords", "Default keywords, separated by commas", g.keywords)}
        </section>
        <section className="a-card"><h2>Business</h2>
          <p className="a-muted">Added to the company’s structured data. Enter only facts that are true; leave the rest empty.</p>
          <div className="a-row">{BUSINESS_FIELDS.slice(0, 5).map(([k, label]) => field(`business.${k}`, label, g.business[k]))}</div>
          <label>Description<textarea name="business.description" rows={2} defaultValue={g.business.description} /></label>
          <div className="a-row">{BUSINESS_FIELDS.slice(5).map(([k, label]) => field(`business.${k}`, label, g.business[k]))}</div>
          <label>Other profiles, one address per line<textarea name="business.profiles" rows={3} defaultValue={g.business.profiles} /></label>
        </section>
        <section className="a-card"><h2>Social</h2><div className="a-row">{NETWORKS.map((n) => field(`social.${n}`, NAMES[n], g.social[n], "https://"))}</div></section>
        <section className="a-card"><h2>Indexing</h2>
          <label className="a-check"><input type="checkbox" name="hideSite" defaultChecked={g.hideSite} /> Hide the whole website from search engines</label>
          <label>Site-wide meta tags, one per line as name = value<textarea name="meta" rows={4} className="sp-code" defaultValue={g.meta.map((m) => `${m.attr === "property" ? "property " : ""}${m.key} = ${m.content}`).join("\n")} placeholder={"author = Musab Industries\nproperty og:locale = en_GB"} /></label>
          <label className="a-check"><input type="checkbox" name="richPins" defaultChecked={g.richPins} /> Pinterest Rich Pins</label>
        </section>
      </ActionForm>
    </>
  );
}
