import Link from "next/link";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db, businesses, contentItems, socialRecurring } from "@/db";
import { Status } from "@/components/automation/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { createSchedule, scheduleAction } from "@/app/admin/actions/social";
import { asRepeat, canApprove } from "@/lib/social-schedule";
import { getSocialSettings } from "@/lib/social-settings";
import { platformLabel } from "@/lib/social-platforms";
import { WEEKDAYS, describeRepeat, occurrences, pkDay } from "@/lib/social-time";
import { allAccounts, businessName, gate, type Query } from "../data";

export default async function Repeating({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await gate("/automation/recurring");
  const q = await searchParams;
  const [rules, posts, accounts, settings] = await Promise.all([
    db.select({ r: socialRecurring, business: businesses.slug }).from(socialRecurring).innerJoin(businesses, eq(businesses.id, socialRecurring.businessId)).orderBy(desc(socialRecurring.id)),
    db.select({ id: contentItems.id, title: contentItems.title, business: businesses.slug }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId))
      .where(and(eq(contentItems.kind, "social_post"), isNotNull(contentItems.approvedAt), inArray(contentItems.status, ["approved", "scheduled", "published"]))).orderBy(desc(contentItems.id)).limit(100),
    allAccounts(), getSocialSettings(),
  ]);
  const used = rules.flatMap((x) => x.r.contentIds);
  const items = used.length ? await db.select({ id: contentItems.id, title: contentItems.title, approvedAt: contentItems.approvedAt }).from(contentItems).where(inArray(contentItems.id, used)) : [];
  const may = canApprove(user, settings);
  const mine = accounts.filter((a) => a.status !== "disabled");
  return (
    <>
      <Title>Repeating posts</Title>
      <Flash q={q} />
      <p className="a-muted">Send an approved post again and again, or take turns through several. Occurrences use the post as it is when they are created; editing a post holds it until you approve it again.</p>
      <section className="a-card">
        <h2>Schedules</h2>
        {rules.length === 0 && <p className="a-muted">No repeating schedules yet.</p>}
        <ul className="au-list">
          {rules.map(({ r, business: slug }) => {
            const next = r.status === "active" ? occurrences(asRepeat(r), new Date(), new Date(Date.now() + 400 * 86_400_000), 3) : [];
            const waiting = items.filter((i) => r.contentIds.includes(i.id) && !i.approvedAt);
            return (
              <li key={r.id} className="au-delivery">
                <div className="au-line"><div><b>{r.name}</b><span className="a-muted">{businessName(slug)} · {describeRepeat(asRepeat(r))} · from {r.startDate}{r.endDate ? ` to ${r.endDate}` : ""}</span></div><Status status={r.status} /></div>
                <p className="a-muted">Posts, in turn: {r.contentIds.map((id, i) => { const item = items.find((x) => x.id === id); return <span key={`${id}-${i}`}>{i > 0 && ", "}{item ? <Link href={`/automation/posts/${id}`}>{item.title}</Link> : "a deleted post"}</span>; })}</p>
                <p className="a-muted">To: {accounts.filter((a) => r.accountIds.includes(a.id)).map((a) => `${platformLabel(a.platform)} (${a.name})`).join(", ") || "no account left"}</p>
                {waiting.length > 0 && <p className="au-note bad">Held until approved: {waiting.map((w) => w.title).join(", ")}</p>}
                {next.length > 0 && <p className="a-muted">Next: {next.map((o) => fmt(o.at)).join(" · ")}</p>}
                {may && (
                  <form action={scheduleAction} className="a-row"><input type="hidden" name="id" value={r.id} />
                    {r.status === "active" && <Submit className="a-btn ghost" name="intent" value="pause">Pause</Submit>}
                    {r.status === "paused" && <Submit name="intent" value="resume">Resume</Submit>}
                    <Submit className="a-btn danger" name="intent" value="delete" confirm="Delete this schedule and its unsent posts?">Delete</Submit>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <section className="a-card">
        <h2>New schedule</h2>
        {!may ? <p className="a-muted">Only the owner can create repeating schedules.</p> : (
          <>
            {posts.length === 0 || mine.length === 0 ? (
              <p>{posts.length === 0 ? <>Approve at least one post first. <Link href="/automation/compose">Write one</Link></> : <>Add a social account first. <Link href="/automation/accounts">Open Accounts</Link></>}</p>
            ) : (
              <form action={createSchedule} className="a-form">
                <label>Name<input name="name" required maxLength={100} placeholder="e.g. Monday product spotlight" /></label>
                <fieldset className="au-checks au-scrollbox"><legend>Posts (several take turns)</legend>{posts.map((p) => <label key={p.id} className="a-check"><input type="checkbox" name="post" value={p.id} /> {p.title} <span className="a-muted">· {businessName(p.business)}</span></label>)}</fieldset>
                <fieldset className="au-checks"><legend>Accounts</legend>{mine.map((a) => <label key={a.id} className="a-check"><input type="checkbox" name="account" value={a.id} /> {platformLabel(a.platform)}: {a.name}</label>)}</fieldset>
                <div className="a-row">
                  <label>How often<select name="frequency" defaultValue="weekly"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
                  <label>Every (1 = every time)<input name="interval" type="number" min={1} max={52} defaultValue={1} required /></label>
                  <label>Time, Pakistan<input name="time" type="time" defaultValue="10:00" required /></label>
                </div>
                <fieldset className="au-days"><legend>Days of the week (weekly)</legend>{[1, 2, 3, 4, 5, 6, 0].map((d) => <label key={d} className="a-check"><input type="checkbox" name="weekday" value={d} defaultChecked={d === 1} /> {WEEKDAYS[d].slice(0, 3)}</label>)}</fieldset>
                <div className="a-row">
                  <label>Day of the month (monthly)<input name="monthDay" type="number" min={1} max={31} defaultValue={1} /></label>
                  <label>Start date<input name="startDate" type="date" defaultValue={pkDay(new Date())} required /></label>
                  <label>End date (optional)<input name="endDate" type="date" /></label>
                </div>
                <Submit>Create schedule</Submit>
              </form>
            )}
          </>
        )}
      </section>
    </>
  );
}
