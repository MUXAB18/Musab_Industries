import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, contentItems, followupJobs, socialEvents, socialPosts } from "@/db";
import { gate, allAccounts, deliveries, withStatus, type Query } from "./data";
import { DeliveryRow, Status } from "@/components/automation/ui";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { BarChart, CardHead, Notices, Shortcuts, Switch, type Notice } from "@/components/admin/dash";
import Icon from "@/components/admin/icons";
import { personName } from "@/components/admin/Shell";
import Submit from "@/components/admin/Submit";
import { setPaused } from "../admin/actions/social";
import { getSocialSettings, lastBeat } from "@/lib/social-settings";
import { PLATFORMS, PLATFORM, platformLabel } from "@/lib/social-platforms";
import { stats } from "@/lib/stats";
import { emailMode } from "@/lib/email";
import { telegramConfigured } from "@/lib/telegram";
import { aiConfigured } from "@/lib/ai";

/** Posts per day in Pakistan time: sent in the last 7 days, or going out in the next 7. */
async function perDay(next: boolean) {
  const today = sql`(now() at time zone 'Asia/Karachi')::date`;
  const from = next ? today : sql`${today} - 6`, to = next ? sql`${today} + 6` : today;
  const match = next
    ? sql`p.status in ('scheduled','publishing') and (coalesce(p.next_attempt_at, p.scheduled_at) at time zone 'Asia/Karachi')::date = d::date`
    : sql`p.status = 'published' and (p.published_at at time zone 'Asia/Karachi')::date = d::date`;
  return (await db.execute(sql`
    select to_char(d, 'Dy DD') as label, count(p.id)::int as n from generate_series((${from})::timestamp, (${to})::timestamp, interval '1 day') d
    left join social_posts p on ${match} group by d order by d`)).rows as { label: string; n: number }[];
}

export default async function Overview({ searchParams }: { searchParams: Promise<Query & { view?: string }> }) {
  const user = await gate();
  const q = await searchParams, next = q.view === "next";
  const [settings, beat, accounts, attention, upcoming, [counts], [review], events, bars, { due }, [failed], telegram] = await Promise.all([
    getSocialSettings(), lastBeat(), allAccounts(),
    deliveries(withStatus("failed", "ready_to_copy"), { newest: true, limit: 6 }),
    deliveries(and(withStatus("scheduled", "publishing")), { limit: 6 }),
    db.select({
      scheduled: sql<number>`count(*) filter (where status in ('scheduled','publishing') and scheduled_at < now() + interval '7 days')::int`,
      attention: sql<number>`count(*) filter (where status in ('failed','ready_to_copy'))::int`,
      published: sql<number>`count(*) filter (where status = 'published' and published_at > now() - interval '7 days')::int`,
    }).from(socialPosts),
    db.select({ n: sql<number>`count(*)::int` }).from(contentItems).where(and(eq(contentItems.kind, "social_post"), eq(contentItems.status, "review"))),
    db.select().from(socialEvents).orderBy(desc(socialEvents.id)).limit(7),
    perDay(next),
    stats(),
    db.select({ n: sql<number>`count(*)::int` }).from(followupJobs).where(eq(followupJobs.status, "failed")),
    telegramConfigured(),
  ]);
  const soon = Date.now() + settings.tokenWarnDays * 86_400_000;
  const broken = accounts.filter((a) => a.status === "reconnect" || (a.status === "active" && a.expiresAt && +a.expiresAt < soon));
  const quiet = !beat || Date.now() - +beat > 10 * 60_000;
  const scheduled = upcoming.length > 0 || counts.scheduled > 0;
  const warnings: Notice[] = [
    ...(quiet ? [{ text: `${beat ? `The scheduler last ran ${fmt(beat)}.` : "The scheduler has not run yet."} Scheduled posts are sent only while it runs.`, bad: scheduled, href: "/automation/settings#scheduler" }] : []),
    ...(accounts.length === 0 ? [{ text: "Start by adding your social accounts.", href: "/automation/accounts" }] : []),
    ...broken.map((a) => ({ text: `${platformLabel(a.platform)} account “${a.name}” ${a.status === "reconnect" ? "needs to be reconnected" : `expires ${fmt(a.expiresAt, false)}`}.`, bad: true, href: "/automation/accounts" })),
    ...(emailMode() === "log" ? [{ text: "Email is not configured. Auto replies and follow-ups are recorded but NOT sent.", bad: true }] : []),
    ...(!telegram ? [{ text: "Telegram is not connected, so hot lead alerts are not delivered.", bad: true, href: "/automation/settings" }] : []),
    ...(failed.n ? [{ text: `${failed.n} email or alert job(s) failed after retries.`, bad: true, href: "/automation/settings#logs" }] : []),
    ...(!aiConfigured() ? [{ text: "AI drafting is off until ANTHROPIC_API_KEY is set." }] : []),
  ];
  const platforms = PLATFORMS.map((p) => {
    const own = accounts.filter((a) => a.platform === p && a.status !== "disabled");
    const state = !own.length ? "Not added" : own.some((a) => broken.includes(a)) ? "Needs you" : p === "gbp" ? "Copy and paste" : "Connected";
    return { p, label: PLATFORM[p].label, name: own.map((a) => a.name).join(", "), state };
  });
  return (
    <>
      <Title actions={<div className="d-top"><span className="d-pill"><Icon name="calendar" size={18} />Pakistan time</span><Link href="/automation/compose" className="a-btn"><Icon name="plus" size={18} />New post</Link></div>}>Hello, {personName(user.email)}</Title>
      <Flash q={q} />
      {settings.paused && (
        <div className="a-flash bad au-bar"><span><b>Publishing is paused.</b> Nothing will be sent.</span>
          {user.role === "owner" && <form action={setPaused}><input type="hidden" name="paused" value="0" /><Submit>Resume publishing</Submit></form>}
        </div>
      )}
      <Notices items={warnings} />
      {attention.length > 0 && (
        <section className="a-card"><CardHead title="Needs you" href="/automation/queue#attention" label="Open the queue" /><ul className="au-list">{attention.map((d) => <DeliveryRow key={d.post.id} d={d} back="/automation" />)}</ul>
          {counts.attention > attention.length && <Link href="/automation/queue#attention">See all {counts.attention}</Link>}
        </section>
      )}
      <div className="d-grid">
        <section className="a-card d-who">
          <CardHead title="Your accounts" note="Used by all categories" href="/automation/accounts" label="Open social accounts" />
          <ul className="d-stack">
            {platforms.map((x) => (
              <li key={x.p}>
                <Link href="/automation/accounts">
                  <span className="a-avatar">{x.label[0]}</span>
                  <span><b>{x.label}</b><small>{x.name || "No account"}</small></span>
                  <span><small>{x.state}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="a-card d-chartcard">
          <CardHead title="Posts per day" note={next ? "Going out in the next 7 days" : "Published in the last 7 days"} href={next ? "/automation/calendar" : "/automation/results?days=7"} label={next ? "Open the calendar" : "Open results"}>
            <Switch label="Chart period" items={[{ href: "/automation", text: "Published", on: !next }, { href: "/automation?view=next", text: "Coming", on: next }]} />
          </CardHead>
          <BarChart bars={bars} empty={next ? "Nothing is scheduled for these days." : "Nothing was published in these days."} />
        </section>

        <section className="a-card d-side">
          <CardHead title="This week" href="/automation/queue" label="Open the queue" />
          <p className="d-big"><span>Going out in 7 days</span><b>{counts.scheduled}</b></p>
          <Shortcuts items={[
            { href: "/automation/compose", label: "New post", icon: "pencil" }, { href: "/automation/calendar", label: "Calendar", icon: "calendar" },
            { href: "/automation/queue", label: "Queue", icon: "queue" }, { href: "/automation/media", label: "Pictures", icon: "image" },
          ]} />
          <ul className="d-counts">
            <li><Link href="/automation/posts?status=review"><span>Waiting for approval</span><b>{review.n}</b></Link></li>
            <li><Link href="/automation/queue#attention"><span>Need you</span><b>{counts.attention}</b></Link></li>
            <li><Link href="/automation/results?days=7"><span>Published in 7 days</span><b>{counts.published}</b></Link></li>
          </ul>
          {!settings.paused && user.role === "owner" && (
            <form action={setPaused} className="d-stop"><input type="hidden" name="paused" value="1" /><Submit className="a-btn danger" confirm="Pause all publishing? Scheduled posts stay in the queue and nothing is sent until you resume.">Pause all publishing</Submit></form>
          )}
        </section>

        <section className="a-card d-main">
          <CardHead title="Coming up" note="The next posts to be sent" href="/automation/queue" label="Open the queue" />
          {upcoming.length ? <div className="a-scroll"><table><thead><tr><th>Post</th><th>Platform</th><th>When</th><th>Status</th></tr></thead><tbody>
            {upcoming.map(({ post, item, account }) => (
              <tr key={post.id}>
                <td><span className="d-name"><span className="a-avatar soft">{platformLabel(account.platform)[0]}</span><Link href={`/automation/posts/${item.id}`}>{item.title}</Link></span></td>
                <td>{platformLabel(account.platform)}</td><td>{fmt(post.nextAttemptAt ?? post.scheduledAt)}</td><td><Status status={post.status} /></td>
              </tr>
            ))}
          </tbody></table></div> : <p className="a-muted">Nothing is scheduled. <Link href="/automation/compose">Write a post</Link> or set up a <Link href="/automation/recurring">repeating schedule</Link>.</p>}
        </section>

        <section className="a-card d-foot" id="due">
          <CardHead title="Follow-ups" note="Emails and reminders due today" />
          {due.length ? <ul className="d-due">{due.map((d) => {
            const name = d.company || `Lead ${d.lead_id}`;
            return <li key={`${d.template_key}-${d.id}`}><span className="a-avatar soft">{name[0].toUpperCase()}</span><div><Link href={`/admin/leads/${d.lead_id}`}>{name}</Link><small>{d.template_key.replace("_", " day ")} · {fmt(d.run_at)}</small></div></li>;
          })}</ul> : <p className="a-muted">Nothing due today.</p>}
        </section>

        <section className="a-card d-side2">
          <CardHead title="Recent activity" />
          {events.length ? <ul className="au-activity">{events.map((e) => <li key={e.id} className={e.level}><time dateTime={e.createdAt.toISOString()}>{fmt(e.createdAt)}</time><span>{e.contentItemId ? <Link href={`/automation/posts/${e.contentItemId}`}>{e.message}</Link> : e.message}{e.actor ? <em> {e.actor}</em> : null}</span></li>)}</ul> : <p className="a-muted">Nothing has happened yet.</p>}
        </section>
      </div>
    </>
  );
}
