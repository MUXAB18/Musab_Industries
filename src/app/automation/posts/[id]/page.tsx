import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, socialEvents, socialPosts } from "@/db";
import Composer from "@/components/automation/Composer";
import { DeliveryRow, Pictures, Status } from "@/components/automation/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { postDecision, scheduleApproved } from "@/app/admin/actions/social";
import { accountsFor, loadPost, repeatsUsing } from "@/lib/social-schedule";
import { mediaOf, versionOf } from "@/lib/social";
import { findClaims } from "@/lib/claims";
import { getVerifiedClaims } from "@/lib/settings";
import { platformLabel } from "@/lib/social-platforms";
import { pkInput } from "@/lib/social-time";
import { composerProps } from "../../composer-data";
import { businessName, deliveries, gate, type Query } from "../../data";

export default async function Post({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const id = Number((await params).id);
  const user = await gate(Number.isInteger(id) ? `/automation/posts/${id}` : "/automation/posts");
  if (!Number.isInteger(id) || id <= 0) notFound();
  const row = await loadPost(id).catch((e) => { if (String(e.message).includes("no longer exists")) return null; throw e; });
  if (!row) notFound();
  const { item, slug } = row;
  const [rows, repeats, props, accounts, events, verified] = await Promise.all([
    deliveries(eq(socialPosts.contentItemId, id), { newest: true, limit: 200 }), repeatsUsing(id), composerProps(user), accountsFor(),
    db.select().from(socialEvents).where(eq(socialEvents.contentItemId, id)).orderBy(desc(socialEvents.id)).limit(20), getVerifiedClaims(),
  ]);
  const claims = findClaims([item.title, item.body, ...Object.values(item.variants ?? {})].join("\n"), verified);
  const sent = rows.some((r) => r.post.status === "published");
  const editable = !sent || repeats.length > 0;
  const approved = !!item.approvedAt && ["approved", "scheduled", "published"].includes(item.status);
  const planAt = item.plan?.at ? new Date(item.plan.at) : null;
  const plan = item.plan?.mode === "now" ? "publish straight away" : item.plan?.mode === "queue" ? "go to the next free posting time" : item.plan?.mode === "at" && planAt ? `go out ${fmt(planAt)}` : "wait until someone picks a time";
  const planned = accounts.filter((a) => item.plan?.accounts.includes(a.id));
  const composer = (
    <Composer {...props} key={`${item.status}-${item.body.length}-${mediaOf(item).length}-${item.approvedAt?.getTime() ?? 0}`}
      initial={{ id, business: slug, title: item.title, body: item.body, variants: item.variants ?? {}, media: mediaOf(item), addLink: item.addLink, accounts: item.plan?.accounts ?? [], mode: item.plan?.mode ?? "none", at: planAt ? pkInput(planAt) : "" }} />
  );
  return (
    <>
      <Link href="/automation/posts" className="a-muted">← All posts</Link>
      <Title actions={<Status status={item.status} />}>{item.title}</Title>
      <p className="a-muted">{businessName(slug)} · {item.createdBy === "automation" ? "drafted by automation" : item.createdBy ? `by ${item.createdBy}` : item.aiGenerated ? "AI draft" : "written by hand"} · {fmt(item.createdAt)}{item.approvedBy ? ` · approved by ${item.approvedBy}` : ""}</p>
      <Flash q={await searchParams} />
      {item.reviewNote && <p className="a-flash">Note from the reviewer: {item.reviewNote}</p>}
      {claims.length > 0 && <p className="a-flash bad">Contains unverified claims ({claims.join(", ")}). It cannot be approved until they are removed.</p>}
      {repeats.length > 0 && <p className="a-flash">Used by the repeating schedule {repeats.map((r) => `“${r.name}”`).join(", ")}. <Link href="/automation/recurring">Open Repeating</Link></p>}

      {item.status === "review" && (
        <section className="a-card">
          <h2>Waiting for approval</h2>
          <p>When approved it will {plan}{planned.length ? ` on ${planned.map((a) => `${platformLabel(a.platform)} (${a.accountName})`).join(", ")}` : ". No account is chosen yet"}.</p>
          {props.canApprove ? (
            <>
              <form action={postDecision}><input type="hidden" name="id" value={id} /><input type="hidden" name="seen" value={versionOf(item)} /><Submit name="intent" value="approve" confirm={item.plan?.mode === "now" && planned.length ? "Approve and publish to the live pages now?" : undefined}>Approve as it is</Submit></form>
              <form action={postDecision} className="a-row"><input type="hidden" name="id" value={id} /><label className="au-grow">Note for the writer<input name="note" maxLength={500} /></label><Submit className="a-btn ghost" name="intent" value="changes">Send back for changes</Submit><Submit className="a-btn danger" name="intent" value="reject" confirm="Reject this post?">Reject</Submit></form>
            </>
          ) : <p className="a-muted">The owner has to approve it.</p>}
        </section>
      )}

      {approved && (
        <section className="a-card">
          <h2>Schedule</h2>
          {accounts.length === 0 ? <p>No accounts yet. <Link href="/automation/accounts">Add one under Accounts</Link>.</p> : (
            <form action={scheduleApproved} className="a-form">
              <input type="hidden" name="id" value={id} />
              <fieldset className="au-checks"><legend>Accounts</legend>{accounts.map((a) => <label key={a.id} className="a-check"><input type="checkbox" name="account" value={a.id} defaultChecked={item.plan?.accounts.includes(a.id)} /> {platformLabel(a.platform)}: {a.accountName}</label>)}</fieldset>
              <div className="a-row">
                <label>Date and time, Pakistan time<input type="datetime-local" name="at" /></label>
                <Submit name="intent" value="at">Schedule</Submit>
                <Submit className="a-btn ghost" name="intent" value="queue">Add to queue</Submit>
                <Submit className="a-btn ghost" name="intent" value="now" confirm="Publish to the ticked accounts now? Connected accounts post to the live pages immediately.">Publish now</Submit>
              </div>
            </form>
          )}
        </section>
      )}

      {rows.length > 0 && <section className="a-card"><h2>Where it goes</h2><ul className="au-list">{rows.map((d) => <DeliveryRow key={d.post.id} d={d} back={`/automation/posts/${id}`} showTitle={false} />)}</ul></section>}

      {!editable ? (
        <section className="a-card"><h2>What was posted</h2><pre className="a-pre">{item.body}</pre>
          {Object.entries(item.variants ?? {}).map(([k, v]) => <div key={k}><h3>{platformLabel(k)}</h3><pre className="a-pre">{v}</pre></div>)}
          <Pictures media={mediaOf(item)} /><p className="a-muted">Published posts are kept as they were. Duplicate it to post again.</p>
        </section>
      ) : approved ? (
        <details className="a-card au-edit"><summary>Edit post (it will need approval again, and unsent times are cleared)</summary>{composer}</details>
      ) : composer}

      <section className="a-card">
        <div className="a-row">
          <form action={postDecision}><input type="hidden" name="id" value={id} /><Submit className="a-btn ghost" name="intent" value="duplicate">Duplicate</Submit></form>
          {approved && !sent && props.canApprove && <form action={postDecision}><input type="hidden" name="id" value={id} /><Submit className="a-btn danger" name="intent" value="reject" confirm="Reject this post? Everything not yet sent is removed from the schedule.">Withdraw approval and reject</Submit></form>}
          {!sent && <form action={postDecision}><input type="hidden" name="id" value={id} /><Submit className="a-btn danger" name="intent" value="delete" confirm="Delete this post for good?">Delete</Submit></form>}
        </div>
        {events.length > 0 && <details><summary>History</summary><ul className="au-activity">{events.map((e) => <li key={e.id} className={e.level}><time dateTime={e.createdAt.toISOString()}>{fmt(e.createdAt)}</time><span>{e.message}{e.actor ? <em> {e.actor}</em> : null}</span></li>)}</ul></details>}
      </section>
    </>
  );
}
