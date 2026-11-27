import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, socialAccounts, socialPosts, contentItems, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { stats } from "@/lib/stats";
import { campaignLink } from "@/lib/social";
import { SLUGS, businesses as config, type Slug } from "@/config/businesses";
import { postAction, removeAccount, saveAccount, saveMetrics } from "../../actions/social";
import Submit from "@/components/admin/Submit";
import Copy from "@/components/admin/Copy";
import { Badge, Flash, Title, fmt } from "@/components/admin/ui";

type Acc = typeof socialAccounts.$inferSelect;
function AccountForm({ a }: { a?: Acc }) {
  return (
    <form action={saveAccount} className="a-form">
      {a ? <input type="hidden" name="id" value={a.id} /> : (
        <div className="a-row">
          <label>Business<select name="business">{SLUGS.map((s) => <option key={s} value={s}>{config[s].name}</option>)}</select></label>
          <label>Platform<select name="platform"><option value="facebook">Facebook page</option><option value="instagram">Instagram business</option><option value="linkedin">LinkedIn company page</option><option value="gbp">Google Business Profile (manual)</option></select></label>
        </div>
      )}
      <div className="a-row">
        <label>Account name<input name="accountName" defaultValue={a?.accountName} required /></label>
        <label>Page or account ID<input name="externalId" defaultValue={a?.externalId ?? ""} /></label>
      </div>
      <div className="a-row">
        <label>Access token {a?.accessTokenEncrypted ? "(stored; fill in to replace)" : "(optional)"}<input name="token" type="password" autoComplete="off" /></label>
        <label>Token expires<input name="expiresAt" type="date" defaultValue={a?.expiresAt ? new Date(+a.expiresAt + 5 * 3_600_000).toISOString().slice(0, 10) : ""} /></label>
        {a && <label>Status<select name="status" defaultValue={a.status}><option value="active">active</option><option value="reconnect">reconnect</option><option value="disabled">disabled</option></select></label>}
      </div>
      <Submit>{a ? "Save account" : "Add account"}</Submit>
    </form>
  );
}

export default async function Social({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser();
  const [accounts, posts, s] = await Promise.all([
    db.select({ a: socialAccounts, business: businesses.name }).from(socialAccounts).innerJoin(businesses, eq(businesses.id, socialAccounts.businessId)).orderBy(socialAccounts.id),
    db.select({ p: socialPosts, c: contentItems, a: socialAccounts, slug: businesses.slug }).from(socialPosts).innerJoin(contentItems, eq(contentItems.id, socialPosts.contentItemId)).innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId)).innerJoin(businesses, eq(businesses.id, contentItems.businessId)).orderBy(desc(socialPosts.scheduledAt)).limit(60),
    stats(),
  ]);
  const soon = Date.now() + 7 * 86_400_000;
  return (
    <>
      <Title>Social</Title>
      <Flash q={await searchParams} />
      <section className="a-card">
        <h2>Best posts</h2>
        {s.topPosts.length ? <ul className="a-list">{s.topPosts.map((p, i) => <li key={i}><span>{p.platform}: {p.title}</span><em>{p.engagement} engagements · {p.impressions} views</em></li>)}</ul> : <p className="a-muted">Results appear after posts are published and measured. The AI writer then uses the best ones as a guide.</p>}
      </section>
      <section className="a-card">
        <h2>Posts</h2>
        {posts.length === 0 && <p className="a-muted">Nothing scheduled. Approve a social draft under <Link href="/admin/content">Content</Link>.</p>}
        {posts.map(({ p, c, a, slug }) => {
          const text = `${c.body}\n\n${campaignLink(slug as Slug, a.platform, c.id)}`;
          return (
            <article key={p.id} className="a-post">
              <p><b><Link href={`/admin/content/${c.id}`}>{c.title}</Link></b> <Badge status={p.status} /><span className="a-muted"> {a.platform}: {a.accountName} · {fmt(p.publishedAt ?? p.scheduledAt)}</span></p>
              {p.error && <p className="a-muted">{p.error}</p>}
              {(p.status === "ready_to_copy" || p.status === "failed") && (
                <>
                  <pre className="a-pre">{text}</pre>
                  <form action={postAction} className="a-row"><input type="hidden" name="id" value={p.id} /><Copy text={text} /><Submit name="intent" value="published">I posted it</Submit><Submit className="a-btn ghost" name="intent" value="retry">Try the API again</Submit><Submit className="a-btn ghost" name="intent" value="cancel">Remove</Submit></form>
                </>
              )}
              {p.status === "scheduled" && <form action={postAction}><input type="hidden" name="id" value={p.id} /><Submit className="a-btn ghost" name="intent" value="cancel">Cancel</Submit></form>}
              {p.status === "published" && (
                <details><summary>Enter results</summary><form action={saveMetrics} className="a-row"><input type="hidden" name="id" value={p.id} />{["impressions", "clicks", "likes", "comments", "shares"].map((m) => <label key={m}>{m}<input name={m} type="number" min={0} /></label>)}<Submit>Save</Submit></form></details>
              )}
            </article>
          );
        })}
      </section>
      <section className="a-card">
        <h2>Accounts</h2>
        <p className="a-muted">Without a token and ID an account works in copy-and-paste mode. Publishing through Meta or LinkedIn needs their app review first.</p>
        {accounts.map(({ a, business }) => {
          const warn = a.status === "reconnect" || (a.expiresAt && +a.expiresAt < soon);
          return (
            <details key={a.id} className="a-post"><summary>{a.platform}: {a.accountName} · {business} <Badge status={warn ? "reconnect" : a.status} /></summary>
              {warn && <p className="a-flash bad">Reconnect this account: paste a new token.</p>}
              {user.role === "owner" ? <><AccountForm a={a} /><form action={removeAccount}><input type="hidden" name="id" value={a.id} /><Submit className="a-btn danger" confirm="Remove this account?">Remove</Submit></form></> : <p className="a-muted">Only the owner can edit accounts.</p>}
            </details>
          );
        })}
        {user.role === "owner" && <details className="a-post" open={!accounts.length}><summary>Add an account</summary><AccountForm /></details>}
      </section>
    </>
  );
}
