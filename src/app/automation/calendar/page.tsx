import CategoryTabs from "@/components/admin/CategoryTabs";
import Link from "next/link";
import { and, eq, sql } from "drizzle-orm";
import { db, businesses, contentItems, socialPosts } from "@/db";
import { statusLabel } from "@/components/automation/ui";
import { Flash, Title } from "@/components/admin/ui";
import { PLATFORM, PLATFORMS, isPlatform, platformLabel } from "@/lib/social-platforms";
import { addDays, fromPk, pkClock, pkDay, weekdayOf } from "@/lib/social-time";
import { deliveries, gate, ofBusiness, pickBusiness, type Query } from "../data";

type Entry = { key: string; at: Date; href: string; title: string; platform: string; status: string };

export default async function Calendar({ searchParams }: { searchParams: Promise<Query & { month?: string; platform?: string }> }) {
  await gate("/automation/calendar");
  const q = await searchParams, business = pickBusiness(q.business), platform = isPlatform(q.platform ?? "") ? q.platform! : null;
  const today = pkDay(new Date());
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(q.month ?? "") ? q.month! : today.slice(0, 7);
  const first = `${month}-01`, next = addDays(first, 32).slice(0, 7), prev = addDays(first, -1).slice(0, 7);
  const start = addDays(first, -((weekdayOf(first) + 6) % 7)), end = addDays(`${next}-01`, (8 - weekdayOf(`${next}-01`)) % 7);
  const from = fromPk(start, "00:00")!.toISOString(), to = fromPk(end, "00:00")!.toISOString();
  const when = sql`coalesce(${socialPosts.publishedAt}, ${socialPosts.scheduledAt})`;
  const [rows, waiting] = await Promise.all([
    deliveries(and(sql`${when} >= ${from}::timestamptz and ${when} < ${to}::timestamptz`, sql`${socialPosts.status} <> 'cancelled'`, ofBusiness(business), platform ? sql`social_accounts.platform = ${platform}` : undefined), { limit: 1000 }),
    db.select({ item: contentItems }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId))
      .where(and(eq(contentItems.kind, "social_post"), eq(contentItems.status, "review"), sql`${contentItems.plan}->>'mode' = 'at'`, ofBusiness(business))),
  ]);
  const entries: Entry[] = [
    ...rows.map((d) => ({ key: `p${d.post.id}`, at: d.post.publishedAt ?? d.post.scheduledAt, href: `/automation/posts/${d.item.id}`, title: d.item.title, platform: d.account.platform, status: d.post.status })),
    ...waiting.filter(({ item }) => item.plan?.at && (!platform || item.platform === platform)).map(({ item }) => ({ key: `r${item.id}`, at: new Date(item.plan!.at!), href: `/automation/posts/${item.id}`, title: item.title, platform: item.platform ?? "", status: "review" })),
  ].sort((a, b) => +a.at - +b.at);
  const days: string[] = [];
  for (let d = start; d < end; d = addDays(d, 1)) days.push(d);
  const link = (change: Record<string, string | null>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ month, business, platform, ...change })) if (v) p.set(k, v);
    return `/automation/calendar?${p}`;
  };
  const name = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${first}T00:00:00Z`));
  return (
    <>
      <Title actions={<span className="au-actions-top"><Link href={link({ month: prev })} className="a-btn ghost" aria-label="Previous month">←</Link><Link href={link({ month: today.slice(0, 7) })} className="a-btn ghost">This month</Link><Link href={link({ month: next })} className="a-btn ghost" aria-label="Next month">→</Link></span>}>{name}</Title>
      <Flash q={q} />
      <CategoryTabs path="/automation/calendar" current={business} extra={{ month, ...(platform ? { platform } : {}) }} />
      <nav className="a-tabs small" aria-label="Platform">
        <Link href={link({ platform: null })} aria-current={!platform ? "page" : undefined}>All platforms</Link>
        {PLATFORMS.map((p) => <Link key={p} href={link({ platform: p })} aria-current={platform === p ? "page" : undefined}>{PLATFORM[p].label}</Link>)}
      </nav>
      <div className="au-calendar">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="au-weekday" aria-hidden="true">{d}</div>)}
        {days.map((day) => {
          const list = entries.filter((e) => pkDay(e.at) === day);
          const outside = !day.startsWith(month);
          return (
            <section key={day} className={`au-date${outside ? " outside" : ""}${day === today ? " today" : ""}${list.length ? "" : " empty"}`} aria-label={day}>
              <header>
                <b>{Number(day.slice(8))}<span> {new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", month: "short" }).format(new Date(`${day}T00:00:00Z`))}</span></b>
                {day >= today && <Link href={`/automation/compose?date=${day}${business ? `&business=${business}` : ""}`} aria-label={`New post on ${day}`}>+</Link>}
              </header>
              <ul>
                {list.map((e) => <li key={e.key}><Link href={e.href} className={`s-${e.status}`} title={`${e.title} · ${platformLabel(e.platform)} · ${statusLabel(e.status)}`}><time>{pkClock(e.at)}</time> <span>{e.title}</span><em>{platformLabel(e.platform).split(" ")[0]} · {statusLabel(e.status)}</em></Link></li>)}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="a-muted">Pakistan time. Repeating posts appear up to five weeks ahead. Posts waiting for approval show at their planned time.</p>
    </>
  );
}
