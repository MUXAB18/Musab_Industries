import { stats } from "./stats";
import { getNotifications } from "./settings";
import { sendEmail } from "./email";
import { adminUrl } from "./followups";

export async function buildReport() {
  const s = await stats();
  const list = <T,>(items: T[], line: (x: T) => string) => (items.length ? items.map((x) => `  - ${line(x)}`).join("\n") : "  - none yet");
  return [
    `New leads in the last 7 days: ${s.week} (week before: ${s.prev_week})`,
    `Open hot leads: ${s.hot}    Stale leads: ${s.stale}`,
    `Conversion rate (won / all leads): ${s.conversion}%`,
    `\nLeads by source:\n${list(s.sources, (x) => `${x.source}: ${x.n}`)}`,
    `\nFollow-ups due today: ${s.due.length}`,
    `\nTop keywords (28 days):\n${list(s.topKeywords, (x) => `${x.keyword}: ${x.clicks} clicks, position ${x.position ?? "-"}`)}`,
    `\nTop pages (28 days):\n${list(s.topPages, (x) => `${x.value}: ${x.clicks} clicks`)}`,
    `\nBest social posts:\n${list(s.topPosts, (x) => `${x.platform}: ${x.title} (${x.engagement} engagements)`)}`,
    `\nAdmin panel: ${adminUrl("/admin")}`,
  ].join("\n");
}
export async function sendWeeklyReport() {
  const n = await getNotifications();
  if (!n.weeklyReport || !n.reportEmail) return "skipped";
  return sendEmail({ to: n.reportEmail, subject: "Musab Industries: weekly report", text: await buildReport() });
}
