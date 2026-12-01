import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { desc } from "drizzle-orm";
import { db, appLogs } from "@/db";
import { saveAutomationSettings, setPaused } from "@/app/admin/actions/social";
import { reportNow, saveClaims, saveNotifications } from "@/app/admin/actions/settings";
import { getNotifications, getVerifiedClaims } from "@/lib/settings";
import { getSocialSettings, lastBeat } from "@/lib/social-settings";
import { emailMode } from "@/lib/email";
import { telegramState } from "@/lib/telegram";
import TelegramCard from "@/components/automation/TelegramCard";
import { aiConfigured } from "@/lib/ai";
import { isPublicUrl } from "@/lib/social-media";
import { mainUrl } from "@/config/businesses";
import { businessOptions, gate, type Query } from "../data";

export default async function AutomationSettings({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await gate("/automation/settings");
  const owner = user.role === "owner";
  const [s, beat, notify, claims, logs, bot] = await Promise.all([
    getSocialSettings(), lastBeat(), getNotifications(), getVerifiedClaims(),
    owner ? db.select().from(appLogs).orderBy(desc(appLogs.id)).limit(40) : [],
    telegramState(),
  ]);
  const env = (k: string) => !!process.env[k];
  const running = !!beat && Date.now() - +beat < 10 * 60_000;
  const checks: [string, boolean, string][] = [
    ["Scheduler running", running, beat ? `last ran ${fmt(beat)}` : "has not run yet"],
    ["Public https site address", isPublicUrl(mainUrl()), "NEXT_PUBLIC_SITE_URL (needed for links and Instagram pictures)"],
    ["Token encryption", (process.env.TOKEN_ENCRYPTION_KEY?.length ?? 0) >= 16, "TOKEN_ENCRYPTION_KEY"],
    ["Cron secret", !!process.env.CRON_SECRET, "CRON_SECRET (hosting without a long-running server)"],
    ["LinkedIn publishing", !!process.env.LINKEDIN_API_VERSION, "LINKEDIN_API_VERSION"],
    ["Telegram notices", !!bot?.chatId, "Connect it at the top of this page"],
    ["Email notices", emailMode() === "send", "RESEND_API_KEY, FROM_EMAIL; notices go to the report address below"],
    ["AI drafting", aiConfigured(), "ANTHROPIC_API_KEY"],
    ["Inbound email and social webhooks", env("WEBHOOK_SECRET"), "WEBHOOK_SECRET"],
    ["Google Tag Manager", ["GTM_ID", "GTM_ID_CLOTHING", "GTM_ID_LEATHER", "GTM_ID_SURGICAL"].some(env), "GTM_ID"],
  ];
  return (
    <>
      <Title>Settings</Title>
      <Flash q={await searchParams} />
      {owner && <TelegramCard bot={bot && { chatId: bot.chatId, botName: bot.botName, chatName: bot.chatName, from: bot.from }} />}
      {owner && (
        <section className="a-card"><h2>Publishing</h2>
          <p>{s.paused ? "Paused. Nothing is sent." : "On. Approved posts are sent at their time."}</p>
          <form action={setPaused}><input type="hidden" name="paused" value={s.paused ? "0" : "1"} /><input type="hidden" name="back" value="/automation/settings" /><Submit className={s.paused ? "a-btn" : "a-btn danger"} confirm={s.paused ? undefined : "Pause all publishing?"}>{s.paused ? "Resume publishing" : "Pause all publishing"}</Submit></form>
        </section>
      )}
      {!owner ? <p className="a-muted">Only the owner can change these settings.</p> : (
        <form action={saveAutomationSettings} className="a-card a-form" key={JSON.stringify(s)}>
          <h2>Posting rules</h2>
          <label className="a-check"><input type="checkbox" name="requireOwnerApproval" defaultChecked={s.requireOwnerApproval} /> Only the owner can approve posts</label>
          <div className="a-row">
            <label>Attempts before giving up (1 to 5)<input name="maxAttempts" type="number" min={1} max={5} defaultValue={s.maxAttempts} required /></label>
            <label>Do not send a post more than this many hours late<input name="lateLimitHours" type="number" min={1} max={720} defaultValue={s.lateLimitHours} required /></label>
            <label>Warn this many days before a token expires<input name="tokenWarnDays" type="number" min={1} max={60} defaultValue={s.tokenWarnDays} required /></label>
          </div>
          <p className="a-muted">A failed post is tried again after 5 minutes, 15 minutes, 1 hour and 4 hours, only when it is certain nothing was published.</p>
          <h2>Notices about posts</h2>
          <label className="a-check"><input type="checkbox" name="notifyTelegram" defaultChecked={s.notifyTelegram} /> Telegram message when something needs me</label>
          <label className="a-check"><input type="checkbox" name="notifyEmail" defaultChecked={s.notifyEmail} /> Email when something needs me</label>
          <h2>Automatic drafts</h2>
          <label className="a-check"><input type="checkbox" name="autoDraftBlog" defaultChecked={s.autoDraftBlog} /> Draft a social post when a new website article is published (it waits for approval)</label>
          <h2>Saved hashtags</h2>
          {businessOptions.map((b) => <label key={b.slug}>{b.name}<input name={`hashtags:${b.slug}`} defaultValue={s.hashtags[b.slug] ?? ""} maxLength={600} placeholder="Added with one button while writing a post" /></label>)}
          <Submit>Save settings</Submit>
        </form>
      )}
      {owner && (
        <div className="a-cols">
          <section className="a-card">
            <h2>Alerts and weekly report</h2>
            <form action={saveNotifications} className="a-form" key={JSON.stringify(notify)}>
              <label className="a-check"><input type="checkbox" name="telegramEnabled" defaultChecked={notify.telegramEnabled} /> Telegram alert for hot leads</label>
              <label className="a-check"><input type="checkbox" name="weeklyReport" defaultChecked={notify.weeklyReport} /> Weekly report email (Mondays)</label>
              <label>Send the report to<input name="reportEmail" type="email" defaultValue={notify.reportEmail} /></label>
              <Submit>Save alerts</Submit>
            </form>
            <div className="a-row"><form action={reportNow}><Submit className="a-btn ghost">Send report now</Submit></form></div>
          </section>
          <section className="a-card">
            <h2>Verified claims</h2>
            <p className="a-muted">Certification words are blocked in emails, posts and content. List only what you actually hold, for example: ISO.</p>
            <form action={saveClaims} className="a-form" key={claims.join()}><label>Allowed terms (comma separated)<input name="claims" defaultValue={claims.join(", ")} /></label><label className="a-check"><input type="checkbox" name="held" /> I hold current certificates for these</label><Submit>Save claims</Submit></form>
          </section>
        </div>
      )}
      <section className="a-card" id="scheduler">
        <h2>System check</h2>
        <ul className="a-list">{checks.map(([name, on, detail]) => <li key={name}><span>{name}</span><span className={`a-badge ${on ? "s-active" : ""}`}>{on ? "ready" : "not set"}</span><em>{detail}</em></li>)}</ul>
        <p className="a-muted">A normal server runs the schedule by itself every minute. On serverless hosting such as Vercel, set <code>DISABLE_SCHEDULER=1</code> and have a cron service call this every minute with the header <code>Authorization: Bearer $CRON_SECRET</code>:</p>
        <pre className="a-pre">{`${mainUrl()}/api/cron`}</pre>
      </section>
      {owner && (
        <section className="a-card" id="logs">
          <h2>Recent warnings and errors</h2>
          {logs.length ? <ul className="a-list">{logs.map((l) => <li key={l.id}><em>{fmt(l.createdAt)}</em><span className="a-break">{l.level} · {l.source}: {l.message}</span></li>)}</ul> : <p className="a-muted">Nothing logged.</p>}
        </section>
      )}
    </>
  );
}
