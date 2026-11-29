import CategoryTabs from "@/components/admin/CategoryTabs";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, socialSlots } from "@/db";
import { DeliveryRow } from "@/components/automation/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";
import { addSlots, removeSlot, runNow } from "@/app/admin/actions/social";
import { WEEKDAYS, pkDay } from "@/lib/social-time";
import { and, deliveries, gate, ofBusiness, pickBusiness, withStatus, type Delivery, type Query } from "../data";

const dayTitle = (day: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${day}T00:00:00Z`));
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default async function Queue({ searchParams }: { searchParams: Promise<Query> }) {
  await gate("/automation/queue");
  const q = await searchParams, business = pickBusiness(q.business), back = `/automation/queue${business ? `?business=${business}` : ""}`;
  const [attention, coming, slots] = await Promise.all([
    deliveries(and(withStatus("failed", "ready_to_copy"), ofBusiness(business)), { newest: true, limit: 50 }),
    deliveries(and(withStatus("scheduled", "publishing", "cancelled"), ofBusiness(business)), { limit: 150 }),
    db.select().from(socialSlots).orderBy(asc(socialSlots.time), asc(socialSlots.id)),
  ]);
  // The same time saved twice counts once.
  const times = slots.filter((s, i) => slots.findIndex((x) => x.weekday === s.weekday && x.time === s.time) === i);
  const days = new Map<string, Delivery[]>();
  for (const d of coming) {
    if (d.post.status === "cancelled" && d.post.scheduledAt < new Date()) continue; // old skips are history
    const day = pkDay(d.post.nextAttemptAt ?? d.post.scheduledAt);
    days.set(day, [...(days.get(day) ?? []), d]);
  }
  return (
    <>
      <Title actions={<form action={runNow}><Submit className="a-btn ghost">Send due posts now</Submit></form>}>Queue</Title>
      <Flash q={q} />
      <CategoryTabs path="/automation/queue" current={business} />
      {attention.length > 0 && <section className="a-card" id="attention"><h2>Needs you ({attention.length})</h2><ul className="au-list">{attention.map((d) => <DeliveryRow key={d.post.id} d={d} back={back} />)}</ul></section>}
      <section className="a-card">
        <h2>Coming up</h2>
        {days.size === 0 && <p className="a-muted">Nothing is scheduled. <Link href="/automation/compose">Write a post</Link> or approve one under <Link href="/automation/posts">Posts</Link>.</p>}
        {[...days].sort(([a], [b]) => a.localeCompare(b)).map(([day, list]) => <div key={day} className="au-day"><h3>{dayTitle(day)}</h3><ul className="au-list">{list.map((d) => <DeliveryRow key={d.post.id} d={d} back={back} />)}</ul></div>)}
        <p className="a-muted">All times are Pakistan time.</p>
      </section>
      <section className="a-card" id="times">
        <h2>Posting times</h2>
        <p className="a-muted">One timetable for all your accounts. “Add to queue” puts a post in the next free one of these weekly times.</p>
        <div className="au-slots">
          {times.length === 0 ? <p className="a-muted">No times yet.</p> : (
            <ul>{ORDER.filter((day) => times.some((s) => s.weekday === day)).map((day) => (
              <li key={day}><span>{WEEKDAYS[day]}</span>{times.filter((s) => s.weekday === day).map((s) => (
                <form key={s.id} action={removeSlot}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="back" value={back} /><Submit className="au-chip" confirm={`Remove ${WEEKDAYS[day]} ${s.time}?`}>{s.time} ×</Submit></form>
              ))}</li>
            ))}</ul>
          )}
        </div>
        <form action={addSlots} className="a-form">
          <input type="hidden" name="back" value={back} />
          <label className="a-short">Time, Pakistan<input type="time" name="time" required /></label>
          <fieldset className="au-days"><legend>Days</legend>{ORDER.map((d) => <label key={d} className="a-check"><input type="checkbox" name="weekday" value={d} defaultChecked={d >= 1 && d <= 5} /> {WEEKDAYS[d].slice(0, 3)}</label>)}</fieldset>
          <Submit>Add posting times</Submit>
        </form>
      </section>
    </>
  );
}
