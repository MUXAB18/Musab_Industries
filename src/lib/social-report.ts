import { csv } from "./csv";
import { categoryName } from "./categories";
// Results: what went out, how it did, and which enquiries it brought.
import { sql } from "drizzle-orm";
import { db } from "@/db";

async function rows<T>(q: ReturnType<typeof sql>) { return (await db.execute(q)).rows as T[]; }

export type PostResult = {
  id: number; content_id: number; title: string; business: string; platform: string; account: string; published_at: Date; url: string | null;
  impressions: number | null; clicks: number | null; likes: number | null; comments: number | null; shares: number | null; engagement: number; enquiries: number;
};

/** One row per published post in the period, with its latest numbers. */
export const postResults = (days: number, limit = 500) => rows<PostResult>(sql`
  select p.id, c.id content_id, c.title, b.slug business, a.platform, a.account_name account, p.published_at, p.external_url url,
    m.impressions, m.clicks, m.likes, m.comments, m.shares,
    (coalesce(m.likes,0)+coalesce(m.comments,0)+coalesce(m.shares,0)+coalesce(m.clicks,0))::int engagement,
    (select count(*)::int from leads l where l.utm->>'utm_campaign' = 'content-' || c.id and l.utm->>'utm_source' = a.platform) enquiries
  from social_posts p
  join content_items c on c.id = p.content_item_id join businesses b on b.id = c.business_id join social_accounts a on a.id = p.social_account_id
  left join lateral (select * from post_metrics m where m.social_post_id = p.id order by captured_at desc, id desc limit 1) m on true
  where p.status = 'published' and p.published_at > now() - make_interval(days => ${days}::int)
  order by p.published_at desc limit ${limit}`);

export async function socialReport(days: number) {
  const [posts, [totals], [leads]] = await Promise.all([
    postResults(days, 2000),
    rows<{ failed: number; waiting: number }>(sql`
      select count(*) filter (where status = 'failed')::int failed, count(*) filter (where status = 'ready_to_copy')::int waiting
      from social_posts where scheduled_at > now() - make_interval(days => ${days}::int)`),
    rows<{ n: number }>(sql`select count(*)::int n from leads where source in ('facebook','instagram','linkedin','gbp') and created_at > now() - make_interval(days => ${days}::int)`),
  ]);
  const measured = posts.filter((p) => [p.impressions, p.clicks, p.likes, p.comments, p.shares].some((v) => v != null));
  const sum = (list: PostResult[], k: "impressions" | "clicks" | "likes" | "comments" | "shares" | "engagement") => list.reduce((n, p) => n + (p[k] ?? 0), 0);
  const group = (key: (p: PostResult) => string) => {
    const map = new Map<string, PostResult[]>();
    for (const p of posts) map.set(key(p), [...(map.get(key(p)) ?? []), p]);
    return [...map].map(([label, list]) => ({ label, posts: list.length, impressions: sum(list, "impressions"), engagement: sum(list, "engagement") })).sort((a, b) => b.posts - a.posts);
  };
  // Average engagement by weekday and hour in Pakistan, from posts that have numbers.
  const times = new Map<string, { day: number; hour: number; total: number; n: number }>();
  for (const p of measured) {
    const d = new Date(+new Date(p.published_at) + 5 * 3_600_000), day = d.getUTCDay(), hour = d.getUTCHours(), k = `${day}-${hour}`;
    const t = times.get(k) ?? { day, hour, total: 0, n: 0 };
    times.set(k, { ...t, total: t.total + p.engagement, n: t.n + 1 });
  }
  return {
    posts, published: posts.length, measured: measured.length, failed: totals.failed, waiting: totals.waiting, enquiries: leads.n,
    impressions: sum(posts, "impressions"), clicks: sum(posts, "clicks"), likes: sum(posts, "likes"), comments: sum(posts, "comments"), shares: sum(posts, "shares"),
    byBusiness: group((p) => p.business), byPlatform: group((p) => p.platform),
    top: [...measured].sort((a, b) => b.engagement - a.engagement || (b.impressions ?? 0) - (a.impressions ?? 0)).slice(0, 8),
    bestTimes: [...times.values()].map((t) => ({ ...t, average: Math.round((t.total / t.n) * 10) / 10 })).sort((a, b) => b.average - a.average).slice(0, 5),
  };
}

export function resultsCsv(posts: PostResult[]) {
  const head = ["published_at", "business", "platform", "account", "title", "impressions", "clicks", "likes", "comments", "shares", "enquiries", "url"] as const;
  return csv(head.map((k) => (k === "business" ? "category" : k)), posts.map((p) => head.map((k) => (k === "published_at" ? new Date(p.published_at) : k === "business" ? categoryName(p.business) : p[k]))));
}
