// The publishing engine: sends what is due, retries what safely can be, and says when something needs a person.
import { createHash } from "node:crypto";
import { and, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { db, businesses as businessRows, contentItems, socialAccounts, socialPosts, postMetrics, socialEvents, appLogs } from "@/db";
import { siteUrl, type Slug } from "@/config/businesses";
import { decrypt } from "./crypto";
import { publish, fetchMetrics, testAccount, ReconnectError, PublishError, type PublishAccount, type PublishResult } from "./publishers";
import { errText, log } from "./log";
import { sendTelegram } from "./telegram";
import { sendEmail } from "./email";
import { getNotifications } from "./settings";
import { getSocialSettings, type SocialSettings } from "./social-settings";
import { isPublicUrl, mediaFacts, missingMedia, toPublishMedia } from "./social-media";
import { platformLabel, problems } from "./social-platforms";
import { pkClock, pkDay } from "./social-time";
import { adminUrl } from "./followups";

export const BACKOFF_MIN = [5, 15, 60, 240];
type Item = typeof contentItems.$inferSelect;
type Account = typeof socialAccounts.$inferSelect;

export const publishAccount = (a: Account): PublishAccount =>
  ({ platform: a.platform, externalId: a.externalId, token: a.accessTokenEncrypted ? decrypt(a.accessTokenEncrypted) : null, expiresAt: a.expiresAt });

/** A link that tells the lead pipeline which post an enquiry came from. */
export function campaignLink(slug: Slug, platform: string, contentId: number, page?: string | null) {
  const campaign = platform === "gbp" ? "gbp" : `content-${contentId}`;
  const query = `utm_source=${platform}&utm_medium=social&utm_campaign=${campaign}`;
  return page ? `${page}${page.includes("?") ? "&" : "?"}${query}` : `${siteUrl(slug)}?${query}#quote`;
}

/** Identifies exactly what a person was shown, so approval cannot land on words changed since. */
export const versionOf = (item: Pick<Item, "title" | "body" | "variants" | "media" | "mediaUrl" | "addLink" | "plan">) =>
  createHash("sha256").update(JSON.stringify([item.title, item.body, Object.entries(item.variants ?? {}).sort(), item.media ?? item.mediaUrl, item.addLink, item.plan?.mode, item.plan?.at ?? null, [...(item.plan?.accounts ?? [])].sort()])).digest("base64url").slice(0, 22);

export const mediaOf = (item: Pick<Item, "media" | "mediaUrl">) => item.media ?? (item.mediaUrl ? [item.mediaUrl] : []);
export const textFor = (item: Pick<Item, "body" | "variants">, platform: string) => item.variants?.[platform]?.trim() || item.body;
/** A link to a site that is not public (this computer) is never put on a public page. */
export function linkFor(item: Pick<Item, "id" | "addLink" | "linkUrl">, slug: Slug, platform: string) {
  if (!item.addLink) return null;
  const link = campaignLink(slug, platform, item.id, item.linkUrl);
  return isPublicUrl(link) ? link : null;
}

type EventInfo = { level?: "info" | "warn" | "error"; contentItemId?: number | null; actor?: string | null };
/** Activity history. Never stops the work it is describing. */
export async function logEvent(message: string, info: EventInfo = {}) {
  try { await db.insert(socialEvents).values({ message: message.slice(0, 1000), level: info.level ?? "info", contentItemId: info.contentItemId ?? null, actor: info.actor ?? null }); }
  catch (e) { await log("warn", "social", `Could not record activity: ${errText(e)}`); }
}

/** Something a person should act on: recorded, then sent to Telegram and email where those are set up. */
export async function alert(message: string, info: EventInfo = {}) {
  await logEvent(message, { level: "warn", ...info });
  try {
    const [s, n] = await Promise.all([getSocialSettings(), getNotifications()]);
    const text = `${message}\n${adminUrl(info.contentItemId ? `/automation/posts/${info.contentItemId}` : "/automation")}`;
    if (s.notifyTelegram) await sendTelegram(text).catch((e) => log("warn", "social", errText(e)));
    if (s.notifyEmail && n.reportEmail) await sendEmail({ to: n.reportEmail, subject: "Musab social: needs your attention", text }).catch((e) => log("warn", "social", errText(e)));
  } catch (e) { await log("warn", "social", `Could not send a notice: ${errText(e)}`); }
}

/** A post stuck in "publishing" may already be live, so it is not retried automatically. */
async function releaseStuck() {
  const rows = await db.update(socialPosts).set({ status: "failed", lockedAt: null, error: "Publishing was interrupted. Check the platform before trying again." })
    .where(and(eq(socialPosts.status, "publishing"), sql`${socialPosts.lockedAt} < now() - interval '10 minutes'`)).returning();
  for (const p of rows) await alert("Publishing a post was interrupted. Check the platform before trying again.", { level: "error", contentItemId: p.contentItemId });
}

/** Posts that are far past their time are stopped instead of all going out at once. */
async function expireLate(s: SocialSettings) {
  const rows = await db.update(socialPosts)
    .set({ status: "failed", nextAttemptAt: null, error: `Not sent: its time passed more than ${s.lateLimitHours} hours ago. Post it now or pick a new time.` })
    .where(and(eq(socialPosts.status, "scheduled"), sql`coalesce(${socialPosts.nextAttemptAt}, ${socialPosts.scheduledAt}) < now() - make_interval(hours => ${s.lateLimitHours}::int)`))
    .returning({ id: socialPosts.id });
  if (rows.length) await alert(`${rows.length} scheduled post(s) were not sent because their time had long passed. Review them in the queue.`, { level: "error" });
}

/** Takes one due post so that no other runner can take it too. Only approved content qualifies. */
async function claim(ids?: number[]) {
  const only = ids ? sql`and p.id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})` : sql``;
  const res = await db.execute<{ id: number }>(sql`
    update social_posts set status = 'publishing', locked_at = now(), attempts = attempts + 1, next_attempt_at = null
    where id = (
      select p.id from social_posts p
      join content_items c on c.id = p.content_item_id
      join social_accounts a on a.id = p.social_account_id
      where p.status = 'scheduled' and coalesce(p.next_attempt_at, p.scheduled_at) <= now()
        and c.approved_at is not null and c.status in ('approved','scheduled','published') and a.status <> 'reconnect' ${only}
      order by coalesce(p.next_attempt_at, p.scheduled_at) limit 1 for update of p skip locked
    ) returning id`);
  return res.rows[0]?.id;
}

async function publishOne(id: number, s: SocialSettings) {
  const [row] = await db.select({ post: socialPosts, item: contentItems, acc: socialAccounts, slug: businessRows.slug }).from(socialPosts)
    .innerJoin(contentItems, eq(contentItems.id, socialPosts.contentItemId))
    .innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId))
    .innerJoin(businessRows, eq(businessRows.id, contentItems.businessId))
    .where(eq(socialPosts.id, id));
  if (!row) return;
  const { post, item, acc } = row, name = `${platformLabel(acc.platform)} post "${item.title}"`;
  const set = (v: Partial<typeof socialPosts.$inferInsert>) => db.update(socialPosts).set({ lockedAt: null, ...v }).where(eq(socialPosts.id, id));
  const fail = async (message: string) => {
    await set({ status: "failed", error: message });
    await log("error", "publish", `Post ${id} (${acc.platform}): ${message}`);
    await alert(`${name} failed: ${message}`, { level: "error", contentItemId: item.id });
  };
  let result: PublishResult;
  try {
    if (acc.status === "disabled") return await fail("Account is disabled.");
    // Checked again after the claim: an edit made a moment ago must not go out unapproved.
    if (!item.approvedAt) return await fail("The post was edited just before sending. Approve it again.");
    const list = mediaOf(item), text = textFor(item, acc.platform), link = linkFor(item, row.slug as Slug, acc.platform);
    if ((await missingMedia(list)).length) return await fail("A picture on this post was deleted.");
    const issues = problems(acc.platform, { text, link, media: await mediaFacts(list) });
    if (issues.length) return await fail(issues.join(" "));
    result = await publish({ text, media: toPublishMedia(list), link }, publishAccount(acc));
  } catch (e) {
    if (e instanceof ReconnectError) {
      // Nothing went out, so the post waits and is sent once the account is reconnected.
      await db.update(socialAccounts).set({ status: "reconnect", lastError: e.message }).where(eq(socialAccounts.id, acc.id));
      await set({ status: "scheduled", attempts: Math.max(0, post.attempts - 1), error: `Waiting: ${e.message}` });
      return await alert(`Reconnect ${platformLabel(acc.platform)} account "${acc.accountName}". Its posts are waiting. ${e.message}`, { level: "error", contentItemId: item.id });
    }
    const message = errText(e);
    if (e instanceof PublishError && e.retry && post.attempts < s.maxAttempts) {
      const at = new Date(Date.now() + BACKOFF_MIN[Math.min(post.attempts, BACKOFF_MIN.length) - 1] * 60_000);
      await set({ status: "scheduled", nextAttemptAt: at, error: `Attempt ${post.attempts} of ${s.maxAttempts} failed: ${message} Trying again ${pkDay(at)} ${pkClock(at)}.` });
      return await logEvent(`${name} will be retried: ${message}`, { level: "warn", contentItemId: item.id });
    }
    return await fail(message);
  }
  // Outside the try: if saving the result fails, the row stays "publishing" and is later flagged
  // for a person to check. It must never look like a failure that is safe to send again.
  if (result.status === "published") {
    await set({ status: "published", publishedAt: new Date(), externalPostId: result.externalId, externalUrl: result.url ?? null, error: null });
    await db.update(contentItems).set({ status: "published", publishedAt: new Date() }).where(eq(contentItems.id, item.id));
    await logEvent(`${name} published to ${acc.accountName}.`, { contentItemId: item.id });
  } else {
    await set({ status: "ready_to_copy", error: result.reason });
    await alert(`${name} is ready to copy and publish by hand.`, { level: "info", contentItemId: item.id });
  }
}

/**
 * Sends due posts one at a time. Only content that was approved can ever leave here.
 * The time budget keeps a serverless run from being cut off half way through a post.
 */
export async function publishDuePosts(opts: { ids?: number[]; limit?: number; budgetMs?: number } = {}) {
  await releaseStuck();
  const s = await getSocialSettings();
  if (s.paused || (opts.ids && !opts.ids.length)) return 0;
  await expireLate(s);
  const until = Date.now() + (opts.budgetMs ?? 40_000);
  let n = 0;
  while (n < (opts.limit ?? 20) && Date.now() < until) {
    const id = await claim(opts.ids);
    if (!id) break;
    await publishOne(id, s);
    n++;
  }
  return n;
}

/** Blog and product content scheduled for later goes live when its time arrives. */
export async function publishDueContent() {
  const rows = await db.update(contentItems).set({ status: "published", publishedAt: new Date() })
    .where(and(eq(contentItems.status, "scheduled"), inArray(contentItems.kind, ["blog_post", "product_page"]), lte(contentItems.scheduledAt, new Date()), sql`${contentItems.approvedAt} is not null`))
    .returning({ id: contentItems.id });
  return rows.length;
}

const NUMBERS = ["impressions", "clicks", "likes", "comments", "shares"] as const;

/** Reads the numbers of posts from the last 30 days, or of the posts named. `problem` is the first thing that went wrong. */
export async function collectMetrics(ids?: number[]) {
  const rows = await db.select({ post: socialPosts, acc: socialAccounts }).from(socialPosts).innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId))
    .where(and(eq(socialPosts.status, "published"), eq(socialAccounts.status, "active"), ids ? inArray(socialPosts.id, ids) : sql`${socialPosts.publishedAt} > now() - interval '30 days'`));
  let n = 0, problem = "";
  for (const { post, acc } of rows) {
    if (!post.externalPostId) continue;
    try {
      const m = await fetchMetrics(post.externalPostId, publishAccount(acc));
      if (!m) continue;
      const [last] = await db.select().from(postMetrics).where(eq(postMetrics.socialPostId, post.id)).orderBy(desc(postMetrics.capturedAt), desc(postMetrics.id)).limit(1);
      // A number the platform did not send keeps its last value, including one typed in by hand.
      const next = Object.fromEntries(NUMBERS.map((k) => [k, m[k] ?? last?.[k] ?? null]));
      // Unchanged numbers only move the time they were checked, so an hourly check does not pile up rows.
      if (last && NUMBERS.every((k) => last[k] === next[k])) await db.update(postMetrics).set({ capturedAt: new Date() }).where(eq(postMetrics.id, last.id));
      else await db.insert(postMetrics).values({ socialPostId: post.id, ...next });
      n++;
    } catch (e) {
      if (e instanceof ReconnectError) await db.update(socialAccounts).set({ status: "reconnect", lastError: e.message }).where(eq(socialAccounts.id, acc.id));
      problem ||= errText(e);
      // The same failure is written to the log once a day, not every hour.
      const message = `Post ${post.id}: ${errText(e)}`;
      const [seen] = await db.select({ id: appLogs.id }).from(appLogs).where(and(eq(appLogs.source, "metrics"), eq(appLogs.message, message), sql`${appLogs.createdAt} > now() - interval '1 day'`)).limit(1);
      if (!seen) await log("warn", "metrics", message);
    }
  }
  return { updated: n, problem };
}

/** Asks the platform whether the saved token still works and records the answer. */
export async function checkAccount(id: number) {
  const [acc] = await db.select().from(socialAccounts).where(eq(socialAccounts.id, id));
  if (!acc) throw new Error("That account no longer exists.");
  try {
    const message = await testAccount(publishAccount(acc));
    await db.update(socialAccounts).set({ lastCheckedAt: new Date(), lastError: null, ...(acc.status === "reconnect" ? { status: "active" } : {}) }).where(eq(socialAccounts.id, id));
    return { ok: true, message };
  } catch (e) {
    await db.update(socialAccounts).set({ lastCheckedAt: new Date(), lastError: errText(e), ...(e instanceof ReconnectError ? { status: "reconnect" } : {}) }).where(eq(socialAccounts.id, id));
    return { ok: false, message: errText(e) };
  }
}

/** Daily: warn before a token runs out, and mark the ones that already have. */
export async function checkTokens() {
  const s = await getSocialSettings();
  const rows = await db.select().from(socialAccounts)
    .where(and(eq(socialAccounts.status, "active"), sql`${socialAccounts.expiresAt} < now() + make_interval(days => ${s.tokenWarnDays}::int)`));
  for (const a of rows) {
    const gone = a.expiresAt!.getTime() < Date.now();
    if (gone) await db.update(socialAccounts).set({ status: "reconnect", lastError: "The access token has expired." }).where(eq(socialAccounts.id, a.id));
    await alert(`${platformLabel(a.platform)} account "${a.accountName}": the token ${gone ? "has expired" : `expires on ${pkDay(a.expiresAt!)}`}. Paste a new one under Accounts.`);
  }
  return rows.length;
}
