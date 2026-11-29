import { stats } from "./stats";
import { getNotifications } from "./settings";
import { sendEmail } from "./email";
import { adminUrl } from "./followups";
import { socialReport } from "./social-report";

export async function buildReport() {
  const [s, social] = await Promise.all([stats(), socialReport(7)]);
  const list = <T,>(items: T[], line: (x: T) => string) => (items.length ? items.map((x) => `  - ${line(x)}`).join("\n") : "  - none yet");
  return [
    `New leads in the last 7 days: ${s.week} (week before: ${s.prev_week})`,
    `Open hot leads: ${s.hot}    Stale leads: ${s.stale}`,
    `Conversion rate (won / all leads): ${s.conversion}%`,
    `\nLeads by source:\n${list(s.sources, (x) => `${x.source}: ${x.n}`)}`,
    `\nFollow-ups due today: ${s.due.length}`,
    `\nBest social posts:\n${list(s.topPosts, (x) => `${x.platform}: ${x.title} (${x.engagement} engagements)`)}`,
    `\nSocial, last 7 days: ${social.published} published, ${social.failed} failed, ${social.waiting} waiting to be copied, ${social.enquiries} enquiries from social`,
    `\nAdmin panel: ${adminUrl("/admin")}`,
  ].join("\n");
}
export async function sendWeeklyReport() {
  const n = await getNotifications();
  if (!n.weeklyReport || !n.reportEmail) return "skipped";
  return sendEmail({ to: n.reportEmail, subject: "Musab Industries: weekly report", text: await buildReport() });
}
