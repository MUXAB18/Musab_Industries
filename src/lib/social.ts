import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { db, businesses as businessRows, contentItems, socialAccounts, socialPosts, postMetrics } from "@/db";
import { siteUrl, type Slug } from "@/config/businesses";
import { decrypt } from "./crypto";
import { publish, fetchMetrics, ReconnectError, type PublishAccount } from "./publishers";
import { errText, log } from "./log";
import { sendTelegram } from "./telegram";

const account = (a: typeof socialAccounts.$inferSelect): PublishAccount =>
  ({ platform: a.platform, externalId: a.externalId, token: a.accessTokenEncrypted ? decrypt(a.accessTokenEncrypted) : null, expiresAt: a.expiresAt });

export const campaignLink = (slug: Slug, platform: string, contentId: number) =>
  `${siteUrl(slug)}?utm_source=${platform}&utm_medium=social&utm_campaign=${platform === "gbp" ? "gbp" : `content-${contentId}`}#quote`;

/** Publishes due posts. Only content the owner approved can ever leave here. */
export async function publishDuePosts() {
  // A post stuck in "publishing" may already be live, so it is not retried automatically.
  await db.update(socialPosts).set({ status: "failed", error: "Publishing was interrupted. Check the platform before retrying." })
    .where(and(eq(socialPosts.status, "publishing"), sql`${socialPosts.lockedAt} < now() - interval '10 minutes'`));
  const claimed = await db.execute<{ id: number }>(sql`
    update social_posts set status = 'publishing', locked_at = now()
    where id in (
      select p.id from social_posts p join content_items c on c.id = p.content_item_id
      where p.status = 'scheduled' and p.scheduled_at <= now() and c.approved_at is not null and c.status in ('approved','scheduled','published')
      order by p.scheduled_at limit 10 for update of p skip locked
    ) returning id`);
  for (const { id } of claimed.rows) {
    const [row] = await db.select({ post: socialPosts, item: contentItems, acc: socialAccounts, slug: businessRows.slug }).from(socialPosts)
      .innerJoin(contentItems, eq(contentItems.id, socialPosts.contentItemId))
      .innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId))
      .innerJoin(businessRows, eq(businessRows.id, contentItems.businessId))
      .where(eq(socialPosts.id, id));
    if (!row) continue;
    const set = (v: Partial<typeof socialPosts.$inferInsert>) => db.update(socialPosts).set({ lockedAt: null, ...v }).where(eq(socialPosts.id, id));
    try {
      if (row.acc.status === "disabled") { await set({ status: "failed", error: "Account is disabled." }); continue; }
      const result = await publish({ text: row.item.body, mediaUrl: row.item.mediaUrl, link: campaignLink(row.slug as Slug, row.acc.platform, row.item.id) }, account(row.acc));
      if (result.status === "published") {
        await set({ status: "published", publishedAt: new Date(), externalPostId: result.externalId, error: null });
        await db.update(contentItems).set({ status: "published", publishedAt: new Date() }).where(eq(contentItems.id, row.item.id));
      } else {
        await set({ status: "ready_to_copy", error: result.reason });
        await sendTelegram(`A ${row.acc.platform} post is ready to copy and publish: ${row.item.title}`).catch(() => undefined);
      }
    } catch (e) {
      if (e instanceof ReconnectError) await db.update(socialAccounts).set({ status: "reconnect" }).where(eq(socialAccounts.id, row.acc.id));
      await set({ status: "failed", error: errText(e) });
      await log("error", "publish", `Post ${id} (${row.acc.platform}): ${errText(e)}`);
    }
  }
  return claimed.rows.length;
}

/** Blog and product content scheduled for later goes live when its time arrives. */
export async function publishDueContent() {
  const rows = await db.update(contentItems).set({ status: "published", publishedAt: new Date() })
    .where(and(eq(contentItems.status, "scheduled"), inArray(contentItems.kind, ["blog_post", "product_page"]), lte(contentItems.scheduledAt, new Date()), sql`${contentItems.approvedAt} is not null`))
    .returning({ id: contentItems.id });
  return rows.length;
}

export async function collectMetrics() {
  const rows = await db.select({ post: socialPosts, acc: socialAccounts }).from(socialPosts).innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId))
    .where(and(eq(socialPosts.status, "published"), sql`${socialPosts.publishedAt} > now() - interval '30 days'`, eq(socialAccounts.status, "active")));
  let n = 0;
  for (const { post, acc } of rows) {
    if (!post.externalPostId) continue;
    try {
      const m = await fetchMetrics(post.externalPostId, account(acc));
      if (m) { await db.insert(postMetrics).values({ socialPostId: post.id, ...m }); n++; }
    } catch (e) {
      if (e instanceof ReconnectError) await db.update(socialAccounts).set({ status: "reconnect" }).where(eq(socialAccounts.id, acc.id));
      await log("warn", "metrics", `Post ${post.id}: ${errText(e)}`);
    }
  }
  return n;
}
