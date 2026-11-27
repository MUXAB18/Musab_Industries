import { sql } from "drizzle-orm";
import { db } from "@/db";

async function rows<T>(q: ReturnType<typeof sql>) { return (await db.execute(q)).rows as T[]; }

export async function stats() {
  const [totals] = await rows<{ total: number; fresh: number; hot: number; won: number; closed: number; stale: number; week: number; prev_week: number }>(sql`
    select count(*)::int total,
      count(*) filter (where status='new')::int fresh,
      count(*) filter (where is_hot and status not in ('won','lost'))::int hot,
      count(*) filter (where status='won')::int won,
      count(*) filter (where status in ('won','lost'))::int closed,
      count(*) filter (where status='stale')::int stale,
      count(*) filter (where created_at > now() - interval '7 days')::int week,
      count(*) filter (where created_at <= now() - interval '7 days' and created_at > now() - interval '14 days')::int prev_week
    from leads`);
  const [sources, weekly, due, topKeywords, topPages, topPosts] = await Promise.all([
    rows<{ source: string; n: number }>(sql`select source, count(*)::int n from leads group by source order by n desc`),
    rows<{ week: string; n: number }>(sql`
      select to_char(w, 'DD Mon') week, count(l.id)::int n
      from generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week') w
      left join leads l on date_trunc('week', l.created_at) = w group by w order by w`),
    rows<{ id: number; lead_id: number; template_key: string; run_at: string; company: string | null }>(sql`
      select j.id, j.lead_id, j.template_key, j.run_at, l.company from followup_jobs j join leads l on l.id=j.lead_id
      where j.status='pending' and j.run_at < date_trunc('day', now()) + interval '1 day' and j.template_key like 'followup%'
      union all
      select i.id, i.lead_id, 'manual reminder', i.next_follow_up, l.company from interactions i join leads l on l.id=i.lead_id
      where i.next_follow_up < date_trunc('day', now()) + interval '1 day' and l.status not in ('won','lost')
        and not exists (select 1 from interactions n where n.lead_id=i.lead_id and n.created_at > i.next_follow_up)
      order by 4 limit 50`),
    rows<{ keyword: string; clicks: number; position: string | null }>(sql`
      select k.keyword, coalesce(sum(r.clicks),0)::int clicks, round(avg(r.position),1) position from seo_keywords k
      join seo_rankings r on r.keyword_id=k.id and r.date > current_date - 28 group by k.keyword order by clicks desc, position asc limit 8`),
    rows<{ value: string; clicks: number; impressions: number }>(sql`
      select value, sum(clicks)::int clicks, sum(impressions)::int impressions from seo_search_data where dimension='page' and date > current_date - 28
      group by value order by clicks desc, impressions desc limit 8`),
    rows<{ title: string; platform: string; engagement: number; impressions: number }>(sql`
      select c.title, a.platform, coalesce(m.likes,0)+coalesce(m.comments,0)+coalesce(m.shares,0)+coalesce(m.clicks,0) engagement, coalesce(m.impressions,0) impressions
      from social_posts p join content_items c on c.id=p.content_item_id join social_accounts a on a.id=p.social_account_id
      join lateral (select * from post_metrics m where m.social_post_id=p.id order by captured_at desc limit 1) m on true
      order by engagement desc, impressions desc limit 5`),
  ]);
  const conversion = totals.total ? Math.round((totals.won / totals.total) * 1000) / 10 : 0;
  return { ...totals, conversion, sources, weekly, due, topKeywords, topPages, topPosts };
}
