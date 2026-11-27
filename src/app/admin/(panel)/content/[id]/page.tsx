import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, ne, or, and } from "drizzle-orm";
import { db, contentItems, businesses, socialAccounts, socialPosts } from "@/db";
import { requireUser } from "@/lib/auth";
import { findClaims } from "@/lib/claims";
import { getVerifiedClaims } from "@/lib/settings";
import { reviewContent, schedulePost } from "../../../actions/content";
import Submit from "@/components/admin/Submit";
import { Badge, Flash, Title, fmt } from "@/components/admin/ui";

export default async function Item({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [row] = await db.select({ item: contentItems, business: businesses.name }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId)).where(eq(contentItems.id, id));
  if (!row) notFound();
  const { item } = row, social = item.kind === "social_post";
  const claims = findClaims(`${item.title}\n${item.excerpt ?? ""}\n${item.body}`, await getVerifiedClaims());
  const [accounts, posts] = social ? await Promise.all([
    db.select().from(socialAccounts).where(and(ne(socialAccounts.status, "disabled"), or(eq(socialAccounts.businessId, item.businessId), eq(socialAccounts.platform, "linkedin")))),
    db.select({ p: socialPosts, a: socialAccounts }).from(socialPosts).innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId)).where(eq(socialPosts.contentItemId, id)),
  ]) : [[], []];
  const approved = !!item.approvedAt && item.status !== "draft" && item.status !== "rejected";
  return (
    <>
      <Link href="/admin/content" className="a-muted">← All content</Link>
      <Title actions={<Badge status={item.status} />}>{item.title}</Title>
      <p className="a-muted">{row.business} · {item.platform ?? item.kind.replace("_", " ")} · {item.aiGenerated ? "AI draft" : "written by hand"} · {fmt(item.createdAt)}{item.status === "scheduled" ? ` · scheduled ${fmt(item.scheduledAt)}` : ""}</p>
      <Flash q={await searchParams} />
      {claims.length > 0 && <p className="a-flash bad">Contains unverified claims ({claims.join(", ")}). It cannot be approved until they are removed.</p>}
      <form action={reviewContent} className="a-card a-form" key={`${item.status}-${item.body.length}`}>
        <input type="hidden" name="id" value={id} />
        <label>Title<input name="title" defaultValue={item.title} required /></label>
        {!social && <label>Search description (under 155 characters)<input name="excerpt" defaultValue={item.excerpt ?? ""} maxLength={200} /></label>}
        <label>Text<textarea name="body" rows={16} defaultValue={item.body} required /></label>
        {social ? <label>Public image address (https, needed for Instagram)<input name="mediaUrl" defaultValue={item.mediaUrl ?? ""} placeholder="https://" /></label>
          : <label>Publish later (optional, Pakistan time)<input type="datetime-local" name="publishAt" /></label>}
        <div className="a-row">
          <Submit name="intent" value="approve">{social ? "Approve" : "Approve and publish"}</Submit>
          <Submit className="a-btn ghost" name="intent" value="save">Save changes</Submit>
          <Submit className="a-btn danger" name="intent" value="reject" confirm="Reject this item? Unsent scheduled posts are removed.">Reject</Submit>
        </div>
      </form>
      {social && (
        <section className="a-card">
          <h2>Schedule</h2>
          {!approved ? <p className="a-muted">Approve the post first.</p> : accounts.length === 0 ? <p>No accounts yet. <Link href="/admin/social">Add one under Social</Link>.</p> : (
            <form action={schedulePost} className="a-form">
              <input type="hidden" name="id" value={id} />
              <fieldset><legend>Accounts</legend>{accounts.map((a) => <label key={a.id} className="a-check"><input type="checkbox" name="account" value={a.id} defaultChecked={a.platform === item.platform} /> {a.platform}: {a.accountName}</label>)}</fieldset>
              <label>When (Pakistan time, empty means now)<input type="datetime-local" name="when" /></label>
              <Submit>Schedule</Submit>
            </form>
          )}
          {posts.length > 0 && <ul className="a-list">{posts.map(({ p, a }) => <li key={p.id}><span>{a.platform}: {a.accountName}</span><Badge status={p.status} /><em>{fmt(p.publishedAt ?? p.scheduledAt)}</em></li>)}</ul>}
        </section>
      )}
    </>
  );
}
