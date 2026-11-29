import CategoryTabs from "@/components/admin/CategoryTabs";
import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, businesses, contentItems } from "@/db";
import { Status, statusLabel } from "@/components/automation/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { bulkApprove } from "@/app/admin/actions/social";
import { canApprove } from "@/lib/social-schedule";
import { getSocialSettings } from "@/lib/social-settings";
import { mediaOf, versionOf } from "@/lib/social";
import { platformLabel } from "@/lib/social-platforms";
import { allAccounts, businessName, gate, ofBusiness, pickBusiness, type Query } from "../data";

const TABS = ["review", "draft", "approved", "scheduled", "published", "rejected"];

export default async function Posts({ searchParams }: { searchParams: Promise<Query & { status?: string }> }) {
  const user = await gate("/automation/posts");
  const q = await searchParams, business = pickBusiness(q.business);
  const social = and(eq(contentItems.kind, "social_post"), ofBusiness(business));
  const counts = await db.select({ status: contentItems.status, n: sql<number>`count(*)::int` }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId)).where(social).groupBy(contentItems.status);
  const count = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const status = TABS.includes(q.status ?? "") ? q.status! : count("review") ? "review" : "draft";
  const [rows, accounts, settings] = await Promise.all([
    db.select({ item: contentItems, business: businesses.slug }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId)).where(and(social, eq(contentItems.status, status))).orderBy(desc(contentItems.id)).limit(100),
    allAccounts(), getSocialSettings(),
  ]);
  const bulk = status === "review" && canApprove(user, settings) && rows.length > 0;
  const plan = (item: (typeof rows)[number]["item"]) => {
    const names = [...new Set(accounts.filter((a) => item.plan?.accounts.includes(a.id)).map((a) => platformLabel(a.platform)))];
    const time = item.plan?.mode === "now" ? "on approval" : item.plan?.mode === "queue" ? "next free time" : item.plan?.mode === "at" && item.plan.at ? fmt(item.plan.at) : status === "scheduled" ? fmt(item.scheduledAt) : "no time yet";
    return `${names.join(", ") || (item.platform ? platformLabel(item.platform) : "No account")} · ${time}`;
  };
  const table = (
    <div className="a-scroll"><table>
      <thead><tr>{bulk && <th>Pick</th>}<th>Post</th><th>Category</th><th>Where and when</th><th>Status</th><th>Created</th></tr></thead>
      <tbody>{rows.map(({ item, business: slug }) => (
        <tr key={item.id}>
          {bulk && <td><input type="checkbox" name="post" value={item.id} aria-label={`Select ${item.title}`} /><input type="hidden" name={`seen:${item.id}`} value={versionOf(item)} /></td>}
          <td><div className="au-cell">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {mediaOf(item)[0] && <img src={mediaOf(item)[0]} alt="" loading="lazy" />}
            <div><Link href={`/automation/posts/${item.id}`}>{item.title}</Link><p className="a-muted au-clip">{item.body}</p></div>
          </div></td>
          <td>{businessName(slug)}</td><td>{plan(item)}</td><td><Status status={item.status} /></td><td>{fmt(item.createdAt, false)}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
  return (
    <>
      <Title actions={<span className="au-actions-top"><Link href="/automation/import" className="a-btn ghost">Import many posts</Link><Link href="/automation/compose" className="a-btn">New post</Link></span>}>Posts</Title>
      <Flash q={q} />
      <CategoryTabs path="/automation/posts" current={business} extra={{ status }} />
      <nav className="a-tabs" aria-label="Status">{TABS.map((t) => <Link key={t} href={`/automation/posts?status=${t}${business ? `&business=${business}` : ""}`} aria-current={t === status ? "page" : undefined}>{statusLabel(t)} ({count(t)})</Link>)}</nav>
      <section className="a-card">
        {!rows.length ? <p className="a-muted">{status === "review" ? "Nothing is waiting for approval." : `No posts with status “${statusLabel(status)}”.`} <Link href="/automation/compose">Write a post</Link></p>
          : bulk ? <form action={bulkApprove} className="a-form">{table}<Submit confirm="Approve the ticked posts? Each one then follows its chosen time, and “on approval” posts are published now.">Approve ticked posts</Submit></form> : table}
      </section>
    </>
  );
}
