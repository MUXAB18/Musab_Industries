import { desc } from "drizzle-orm";
import { db, users, appLogs } from "@/db";
import { requireUser } from "@/lib/auth";
import { getFacts, getNotifications, getScoring, getVerifiedClaims } from "@/lib/settings";
import { emailMode } from "@/lib/email";
import { telegramConfigured } from "@/lib/telegram";
import { aiConfigured } from "@/lib/ai";
import { gscConfigured } from "@/lib/gsc";
import { SLUGS, businesses } from "@/config/businesses";
import { addUser, changePassword, removeUser, reportNow, saveBusiness, saveClaims, saveNotifications, saveScoring, testTelegram } from "../../actions/settings";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";

const SCORE = [["moqPoints", "Quantity meets the minimum"], ["businessEmailPoints", "Business email"], ["websitePoints", "Company website given"], ["targetPricePoints", "Target price within range"], ["priorityCountryPoints", "Priority country"], ["messagePoints", "Detailed message"], ["messageMinLength", "Characters that count as detailed"], ["hotThreshold", "Hot lead threshold"]] as const;

export default async function Settings({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const me = await requireUser("owner");
  const [scoring, notify, claims, people, logs, facts] = await Promise.all([
    getScoring(), getNotifications(), getVerifiedClaims(), db.select().from(users).orderBy(users.id),
    db.select().from(appLogs).orderBy(desc(appLogs.id)).limit(40),
    Promise.all(SLUGS.map(async (s) => ({ s, f: await getFacts(s) }))),
  ]);
  const env = (k: string) => !!process.env[k];
  const services: [string, boolean, string][] = [
    ["Email (Resend)", emailMode() === "send", "RESEND_API_KEY, FROM_EMAIL"], ["Telegram alerts", telegramConfigured(), "TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID"],
    ["AI drafting (Claude)", aiConfigured(), "ANTHROPIC_API_KEY"], ["Google Tag Manager", ["GTM_ID", "GTM_ID_CLOTHING", "GTM_ID_LEATHER", "GTM_ID_SURGICAL"].some(env), "GTM_ID"],
    ["Search Console", gscConfigured(), "GOOGLE_SERVICE_ACCOUNT_JSON, GSC_SITE_…"], ["External cron", env("CRON_SECRET"), "CRON_SECRET"], ["Inbound email and social webhooks", env("WEBHOOK_SECRET"), "WEBHOOK_SECRET"],
  ];
  return (
    <>
      <Title>Settings</Title>
      <Flash q={await searchParams} />
      <section className="a-card">
        <h2>Businesses, minimum order and prices</h2>
        {facts.map(({ s, f }) => (
          <details key={s} className="a-post"><summary>{businesses[s].name}: minimum {f.moq}, {f.email}</summary>
            <form action={saveBusiness} className="a-form" key={JSON.stringify(f)}>
              <input type="hidden" name="business" value={s} />
              <div className="a-row"><label>Minimum order (pieces)<input name="moq" type="number" min={1} defaultValue={f.moq} required /></label><label>Sample time (days)<input name="sampleDays" type="number" min={1} defaultValue={f.sampleDays} required /></label><label>Bulk lead time (weeks)<input name="leadWeeks" defaultValue={f.leadWeeks} required /></label></div>
              <div className="a-row"><label>Price range, lowest (USD)<input name="priceMin" type="number" step="0.01" min={0} defaultValue={f.priceMin ?? ""} /></label><label>Price range, highest (USD)<input name="priceMax" type="number" step="0.01" min={0} defaultValue={f.priceMax ?? ""} /></label></div>
              <div className="a-row"><label>Contact email<input name="email" type="email" defaultValue={f.email} required /></label><label>WhatsApp number with country code<input name="whatsapp" defaultValue={f.whatsapp} /></label><label>Opening hours<input name="hours" defaultValue={f.hours} /></label></div>
              <details><summary>Per product minimum and price</summary>
                <div className="a-scroll"><table><thead><tr><th>Product</th><th>Minimum</th><th>Price range text</th></tr></thead><tbody>
                  {businesses[s].products.map((p) => <tr key={p.id}><td>{p.name}</td><td><input name={`moq:${p.id}`} type="number" min={1} defaultValue={f.products[p.id]?.moq ?? ""} aria-label={`${p.name} minimum`} /></td><td><input name={`price:${p.id}`} defaultValue={f.products[p.id]?.price ?? ""} placeholder="USD … to … per piece" aria-label={`${p.name} price`} /></td></tr>)}
                </tbody></table></div>
              </details>
              <Submit>Save {businesses[s].name}</Submit>
            </form>
          </details>
        ))}
      </section>
      <div className="a-cols">
        <section className="a-card">
          <h2>Lead scoring</h2>
          <form action={saveScoring} className="a-form" key={JSON.stringify(scoring)}>
            {SCORE.map(([k, label]) => <label key={k} className="a-inline">{label}<input name={k} type="number" min={0} defaultValue={scoring[k]} required /></label>)}
            <label>Priority countries (comma separated)<textarea name="priorityCountries" rows={3} defaultValue={scoring.priorityCountries.join(", ")} /></label>
            <Submit>Save scoring</Submit>
          </form>
        </section>
        <div>
          <section className="a-card">
            <h2>Notifications</h2>
            <form action={saveNotifications} className="a-form" key={JSON.stringify(notify)}>
              <label className="a-check"><input type="checkbox" name="telegramEnabled" defaultChecked={notify.telegramEnabled} /> Telegram alert for hot leads</label>
              <label className="a-check"><input type="checkbox" name="weeklyReport" defaultChecked={notify.weeklyReport} /> Weekly report email (Mondays)</label>
              <label>Send the report to<input name="reportEmail" type="email" defaultValue={notify.reportEmail} /></label>
              <Submit>Save notifications</Submit>
            </form>
            <div className="a-row"><form action={testTelegram}><Submit className="a-btn ghost">Test Telegram</Submit></form><form action={reportNow}><Submit className="a-btn ghost">Send report now</Submit></form></div>
          </section>
          <section className="a-card">
            <h2>Verified claims</h2>
            <p className="a-muted">Certification words are blocked in emails and content. List only what you actually hold, for example: ISO.</p>
            <form action={saveClaims} className="a-form"><label>Allowed terms (comma separated)<input name="claims" defaultValue={claims.join(", ")} /></label><label className="a-check"><input type="checkbox" name="held" /> I hold current certificates for these</label><Submit>Save claims</Submit></form>
          </section>
        </div>
      </div>
      <section className="a-card">
        <h2>Connected services</h2>
        <ul className="a-list">{services.map(([name, on, vars]) => <li key={name}><span>{name}</span><span className={`a-badge ${on ? "s-active" : ""}`}>{on ? "configured" : "not set"}</span><em>{vars}</em></li>)}</ul>
        <p className="a-muted">These are set in .env.local on the server. Social accounts are managed under Social.</p>
      </section>
      <section className="a-card">
        <h2>Users</h2>
        <ul className="a-list">{people.map((u) => <li key={u.id}><span>{u.email}</span><em>{u.role}</em>{u.id !== me.id && <form action={removeUser}><input type="hidden" name="id" value={u.id} /><Submit className="a-btn ghost" confirm={`Remove ${u.email}?`}>Remove</Submit></form>}</li>)}</ul>
        <form action={addUser} className="a-row"><label>Email<input name="email" type="email" required autoComplete="off" /></label><label>Password (10+ characters)<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label><label>Role<select name="role"><option value="staff">staff (no settings)</option><option value="owner">owner</option></select></label><Submit>Add user</Submit></form>
        <details><summary>Change my password</summary><form action={changePassword} className="a-row"><label>Current<input name="current" type="password" required autoComplete="current-password" /></label><label>New<input name="next" type="password" minLength={10} required autoComplete="new-password" /></label><Submit>Change</Submit></form></details>
      </section>
      <section className="a-card" id="logs">
        <h2>Recent warnings and errors</h2>
        {logs.length ? <ul className="a-list">{logs.map((l) => <li key={l.id}><em>{fmt(l.createdAt)}</em><span className="a-break">{l.level} · {l.source}: {l.message}</span></li>)}</ul> : <p className="a-muted">Nothing logged.</p>}
      </section>
    </>
  );
}
