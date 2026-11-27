import { and, eq, sql } from "drizzle-orm";
import { db, businesses as businessRows, leads, interactions, followupJobs, emailTemplates } from "@/db";
import { type Slug, businesses } from "@/config/businesses";
import { addNote, templateVars } from "./leads";
import { getFacts, getNotifications } from "./settings";
import { sendEmail } from "./email";
import { sendTelegram } from "./telegram";
import { render, defaultTemplates, type TemplateKey } from "./templates";
import { unsubscribeUrl } from "./unsubscribe";
import { errText, log } from "./log";

const MAX_ATTEMPTS = 5;
const BACKOFF_MIN = [1, 5, 30, 120];

export const adminUrl = (path: string) => `${(process.env.ADMIN_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")}${path}`;

/** Claims due jobs so two runners can never take the same one, then runs them. */
export async function processDueJobs(leadId?: number) {
  const claimed = await db.execute<{ id: number }>(sql`
    update followup_jobs set status = 'processing', locked_at = now(), attempts = attempts + 1
    where id in (
      select id from followup_jobs
      where ((status = 'pending' and run_at <= now()) or (status = 'processing' and locked_at < now() - interval '10 minutes'))
      ${leadId ? sql`and lead_id = ${leadId}` : sql``}
      order by run_at limit 25 for update skip locked
    ) returning id`);
  let done = 0;
  for (const { id } of claimed.rows) { await runJob(id); done++; }
  return done;
}

async function runJob(id: number) {
  const [job] = await db.select().from(followupJobs).where(eq(followupJobs.id, id));
  if (!job) return;
  const finish = (status: string, note?: string) =>
    db.update(followupJobs).set({ status, lockedAt: null, lastError: note ?? null, sentAt: status === "sent" || status === "logged" ? new Date() : null }).where(eq(followupJobs.id, id));
  try {
    const [row] = await db.select({ lead: leads, slug: businessRows.slug }).from(leads).innerJoin(businessRows, eq(leads.businessId, businessRows.id)).where(eq(leads.id, job.leadId));
    if (!row) return void (await finish("cancelled", "lead removed"));
    const { lead } = row, slug = row.slug as Slug;

    if (job.templateKey === "hot_alert") {
      const n = await getNotifications();
      if (!n.telegramEnabled) return void (await finish("cancelled", "Telegram alerts are switched off"));
      const result = await sendTelegram([
        `HOT LEAD (score ${lead.score}) - ${businesses[slug].name}`,
        `Company: ${lead.company || "-"}`, `Country: ${lead.country || "-"}`,
        `Quantity: ${lead.quantity?.toLocaleString("en-GB") ?? "-"}`, `Product: ${lead.productInterest || "-"}`,
        adminUrl(`/admin/leads/${lead.id}`),
      ].join("\n"));
      await addNote(lead.id, "system", "internal", result === "sent" ? "Telegram alert sent" : "Telegram alert not sent: Telegram is not configured");
      return void (await finish(result));
    }

    const followup = job.templateKey.startsWith("followup_");
    if (!lead.email) return void (await finish("cancelled", "no email address"));
    if (followup) {
      const [reply] = await db.select({ id: interactions.id }).from(interactions)
        .where(and(eq(interactions.leadId, lead.id), eq(interactions.direction, "in"), sql`${interactions.channel} <> 'system'`)).limit(1);
      if (lead.status !== "new" || lead.unsubscribedAt || reply) return void (await finish("cancelled", "lead replied, unsubscribed or changed status"));
    }
    const key = job.templateKey as TemplateKey;
    const [saved] = await db.select().from(emailTemplates).where(and(eq(emailTemplates.businessId, lead.businessId), eq(emailTemplates.key, key)));
    const tpl = saved ?? defaultTemplates(slug)[key];
    if (!tpl) return void (await finish("failed", `no template ${key}`));
    const unsub = unsubscribeUrl(lead.id, slug);
    const vars = templateVars(lead, slug, await getFacts(slug), unsub);
    const subject = render(tpl.subject, vars);
    let text = render(tpl.body, vars);
    if (followup && !text.includes(unsub)) text += `\n\n--\nNo more follow-ups: ${unsub}`;
    const result = await sendEmail({ to: lead.email, subject, text, idempotencyKey: `lead-${lead.id}-${key}`, headers: followup ? { "List-Unsubscribe": `<${unsub}>` } : undefined });
    await finish(result);
    await addNote(lead.id, "email", "out", result === "sent" ? subject : `[Not sent, email not configured] ${subject}`, text);
  } catch (e) {
    const msg = errText(e);
    if (job.attempts >= MAX_ATTEMPTS) {
      await finish("failed", msg);
      await log("error", "jobs", `Job ${job.templateKey} for lead ${job.leadId} failed after ${job.attempts} attempts: ${msg}`);
      await sendTelegram(`Job failed: ${job.templateKey} for lead ${job.leadId}\n${msg}`).catch(() => undefined);
    } else {
      await db.update(followupJobs).set({ status: "pending", lockedAt: null, lastError: msg, runAt: new Date(Date.now() + BACKOFF_MIN[job.attempts - 1] * 60_000) }).where(eq(followupJobs.id, id));
      await log("warn", "jobs", `Job ${job.templateKey} for lead ${job.leadId} will retry: ${msg}`);
    }
  }
}

/** Leads with no reply or change for 30 days become stale. */
export async function markStale() {
  const res = await db.execute<{ id: number }>(sql`
    update leads l set status = 'stale', updated_at = now()
    where l.status in ('new','contacted')
      and greatest(l.created_at, l.updated_at) < now() - interval '30 days'
      and not exists (select 1 from interactions i where i.lead_id = l.id and i.direction = 'in' and i.channel <> 'system' and i.created_at > now() - interval '30 days')
    returning l.id`);
  for (const { id } of res.rows) {
    await addNote(id, "system", "internal", "Marked stale: no reply for 30 days");
    await db.update(followupJobs).set({ status: "cancelled", lastError: "stale" }).where(and(eq(followupJobs.leadId, id), eq(followupJobs.status, "pending")));
  }
  return res.rows.length;
}
