import { requireSeo } from "@/lib/seo/auth";
import { getTags } from "@/lib/seo/store";
import { TRACKERS, VERIFICATIONS } from "@/lib/seo/site-types";
import { saveTagSettings } from "../../actions/site";
import ActionForm from "@/components/admin/ActionForm";
import { Flash, Title } from "@/components/admin/ui";

export default async function TagsPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireSeo("owner");
  const t = await getTags();
  const envGtm = !!(process.env.GTM_ID || process.env.GTM_ID_CLOTHING || process.env.GTM_ID_LEATHER || process.env.GTM_ID_SURGICAL);
  const status: [string, boolean, string][] = [
    ...TRACKERS.map((x): [string, boolean, string] => [x.label, x.key === "adsLabel" ? !!(t.ads && t.adsLabel) : x.key === "gtm" ? !!t.gtm || envGtm : !!t[x.key], x.key === "gtm" && !t.gtm && envGtm ? "from the server settings" : x.key === "adsLabel" && t.adsLabel && !t.ads ? "needs the Google Ads ID" : ""]),
    ...VERIFICATIONS.map((x): [string, boolean, string] => [`${x.label} verification`, !!t[x.key], ""]),
    ["Custom head code", !!t.head, ""], ["Custom body code", !!t.body, ""],
  ];
  return (
    <>
      <Title>Analytics and Tags</Title>
      <Flash q={await searchParams} />
      <p className="a-flash">Trackers and custom code load only after a visitor accepts analytics cookies. Verification tags are in the page for everyone. Update your privacy notice when you add a tracker.</p>
      <div className="sp-split">
        <ActionForm action={saveTagSettings} submit="Save tags" key={JSON.stringify(t)}>
          <section className="a-card"><h2>Tracking</h2><div className="a-row">{TRACKERS.map((x) => <label key={x.key}>{x.label}<input name={x.key} defaultValue={t[x.key]} placeholder={x.hint} autoComplete="off" /></label>)}</div></section>
          <section className="a-card"><h2>Verification</h2><p className="a-muted">Paste the code, or the whole meta tag.</p><div className="a-row">{VERIFICATIONS.map((x) => <label key={x.key}>{x.label}<input name={x.key} defaultValue={t[x.key]} autoComplete="off" /></label>)}</div></section>
          <section className="a-card"><h2>Custom code</h2>
            <p className="a-flash bad">Code here runs on your public website. Paste only code from a service you trust.</p>
            <label>Added to the head<textarea name="head" rows={6} className="sp-code" defaultValue={t.head} spellCheck={false} /></label>
            <label>Added to the end of the body<textarea name="body" rows={6} className="sp-code" defaultValue={t.body} spellCheck={false} /></label>
          </section>
        </ActionForm>
        <section className="a-card sp-aside"><h2>Status</h2><ul className="a-list">{status.map(([name, on, note]) => <li key={name}><span>{name}</span><em>{note}</em><span className={`a-badge ${on ? "s-active" : ""}`}>{on ? "Active" : "Off"}</span></li>)}</ul></section>
      </div>
    </>
  );
}
