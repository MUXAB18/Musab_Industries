import Link from "next/link";
import { desc, eq, like } from "drizzle-orm";
import { db, contentItems, businesses, settings } from "@/db";
import { aiConfigured } from "@/lib/ai";
import { SLUGS, type Slug } from "@/config/businesses";
import { CATEGORIES, categoryName } from "@/lib/categories";
import { getProducts, type SiteProduct } from "@/lib/catalog";
import { createManual, generate, ideas } from "../../admin/actions/content";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { Status, statusLabel } from "@/components/automation/ui";
import { gate } from "../data";

const TABS = ["draft", "review", "approved", "scheduled", "published", "rejected"];

function Fields({ lists }: { lists: { s: Slug; list: SiteProduct[] }[] }) {
  return (
    <div className="a-row">
      <label>Category<select name="business">{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
      <label>Type<select name="kind"><option value="social_post">Social post</option><option value="blog_post">Blog post</option><option value="product_page">Product page copy</option></select></label>
      <label>Platform (social)<select name="platform"><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="linkedin">LinkedIn</option><option value="gbp">Google Business Profile</option></select></label>
      <label>Product (product copy)<select name="product"><option value="">-</option>{lists.map(({ s, list }) => <optgroup key={s} label={categoryName(s)}>{list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select></label>
    </div>
  );
}

export default async function Content({ searchParams }: { searchParams: Promise<{ status?: string; msg?: string; error?: string }> }) {
  await gate("/automation/content");
  const q = await searchParams;
  const status = TABS.includes(q.status ?? "") ? q.status! : "draft";
  const [rows, saved, lists] = await Promise.all([
    db.select({ item: contentItems, business: businesses.slug }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId)).where(eq(contentItems.status, status)).orderBy(desc(contentItems.createdAt)).limit(100),
    db.select().from(settings).where(like(settings.key, "ideas:%")),
    Promise.all(SLUGS.map(async (s) => ({ s, list: await getProducts(s) }))),
  ]);
  const ai = aiConfigured();
  return (
    <>
      <Title>Content</Title>
      <Flash q={q} />
      <p className="a-muted">Nothing is published until you approve it. Social posts are written and scheduled under <Link href="/automation/posts">Posts</Link>.</p>
      <section className="a-card">
        <h2>Draft with AI</h2>
        {!ai && <p className="a-flash">Add ANTHROPIC_API_KEY to .env.local to turn on AI drafting. You can still write drafts by hand below.</p>}
        <form action={generate} className="a-form">
          <Fields lists={lists} />
          <label>Topic, or search phrase for a blog post<input name="topic" placeholder="e.g. private label leather wallets manufacturer" /></label>
          <label>Extra facts the writer may use (optional)<input name="notes" /></label>
          <Submit>Write draft</Submit>
        </form>
        <form action={ideas} className="a-row">
          <select name="business" aria-label="Category for ideas">{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
          <Submit className="a-btn ghost">Suggest content ideas</Submit>
        </form>
        {saved.map((r) => { return <details key={r.key}><summary>Ideas for {categoryName(r.key.slice(6))}</summary><pre className="a-pre">{(r.value as { text: string }).text}</pre></details>; })}
      </section>
      <details className="a-card"><summary>Write a draft by hand</summary>
        <form action={createManual} className="a-form"><Fields lists={lists} /><label>Title<input name="title" required /></label><label>Text<textarea name="body" rows={8} required /></label><Submit>Save draft</Submit></form>
      </details>
      <div className="a-tabs">{TABS.map((t) => <Link key={t} href={`/automation/content?status=${t}`} aria-current={t === status ? "page" : undefined}>{statusLabel(t)}</Link>)}</div>
      <section className="a-card">
        {rows.length ? <div className="a-scroll"><table><thead><tr><th>Title</th><th>Category</th><th>Type</th><th>Status</th><th>Created</th></tr></thead><tbody>
          {rows.map(({ item, business }) => <tr key={item.id}><td><Link href={`/automation/content/${item.id}`}>{item.title}</Link></td><td>{categoryName(business)}</td><td>{item.platform ?? item.kind.replace("_", " ")}{item.aiGenerated ? " · AI" : ""}</td><td><Status status={item.status} /></td><td>{fmt(item.createdAt)}</td></tr>)}
        </tbody></table></div> : <p className="a-muted">Nothing with status “{statusLabel(status)}”.</p>}
      </section>
    </>
  );
}
