import Link from "next/link";
import { desc, eq, like } from "drizzle-orm";
import { db, contentItems, businesses, settings } from "@/db";
import { requireUser } from "@/lib/auth";
import { aiConfigured } from "@/lib/ai";
import { SLUGS, businesses as config } from "@/config/businesses";
import { createManual, generate, ideas } from "../../actions/content";
import Submit from "@/components/admin/Submit";
import { Badge, Flash, Title, fmt } from "@/components/admin/ui";

const TABS = ["draft", "approved", "scheduled", "published", "rejected"];

function Fields() {
  return (
    <div className="a-row">
      <label>Business<select name="business">{SLUGS.map((s) => <option key={s} value={s}>{config[s].name}</option>)}</select></label>
      <label>Type<select name="kind"><option value="social_post">Social post</option><option value="blog_post">Blog post</option><option value="product_page">Product page copy</option></select></label>
      <label>Platform (social)<select name="platform"><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="linkedin">LinkedIn</option><option value="gbp">Google Business Profile</option></select></label>
      <label>Product (product copy)<select name="product"><option value="">-</option>{SLUGS.map((s) => <optgroup key={s} label={config[s].name}>{config[s].products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select></label>
    </div>
  );
}

export default async function Content({ searchParams }: { searchParams: Promise<{ status?: string; msg?: string; error?: string }> }) {
  await requireUser();
  const q = await searchParams;
  const status = TABS.includes(q.status ?? "") ? q.status! : "draft";
  const [rows, saved] = await Promise.all([
    db.select({ item: contentItems, business: businesses.name }).from(contentItems).innerJoin(businesses, eq(businesses.id, contentItems.businessId)).where(eq(contentItems.status, status)).orderBy(desc(contentItems.createdAt)).limit(100),
    db.select().from(settings).where(like(settings.key, "ideas:%")),
  ]);
  const ai = aiConfigured();
  return (
    <>
      <Title>Content</Title>
      <Flash q={q} />
      <p className="a-muted">Nothing is published until you approve it.</p>
      <section className="a-card">
        <h2>Draft with AI</h2>
        {!ai && <p className="a-flash">Add ANTHROPIC_API_KEY to .env.local to turn on AI drafting. You can still write drafts by hand below.</p>}
        <form action={generate} className="a-form">
          <Fields />
          <label>Topic, or search phrase for a blog post<input name="topic" placeholder="e.g. private label leather wallets manufacturer" /></label>
          <label>Extra facts the writer may use (optional)<input name="notes" /></label>
          <Submit>Write draft</Submit>
        </form>
        <form action={ideas} className="a-row">
          <select name="business" aria-label="Business for ideas">{SLUGS.map((s) => <option key={s} value={s}>{config[s].name}</option>)}</select>
          <Submit className="a-btn ghost">Suggest content ideas</Submit>
        </form>
        {saved.map((r) => { const s = r.key.slice(6) as keyof typeof config; return <details key={r.key}><summary>Ideas for {config[s]?.name}</summary><pre className="a-pre">{(r.value as { text: string }).text}</pre></details>; })}
      </section>
      <details className="a-card"><summary>Write a draft by hand</summary>
        <form action={createManual} className="a-form"><Fields /><label>Title<input name="title" required /></label><label>Text<textarea name="body" rows={8} required /></label><Submit>Save draft</Submit></form>
      </details>
      <div className="a-tabs">{TABS.map((t) => <Link key={t} href={`/admin/content?status=${t}`} aria-current={t === status ? "page" : undefined}>{t}</Link>)}</div>
      <section className="a-card">
        {rows.length ? <div className="a-scroll"><table><thead><tr><th>Title</th><th>Business</th><th>Type</th><th>Status</th><th>Created</th></tr></thead><tbody>
          {rows.map(({ item, business }) => <tr key={item.id}><td><Link href={`/admin/content/${item.id}`}>{item.title}</Link></td><td>{business}</td><td>{item.platform ?? item.kind.replace("_", " ")}{item.aiGenerated ? " · AI" : ""}</td><td><Badge status={item.status} /></td><td>{fmt(item.createdAt)}</td></tr>)}
        </tbody></table></div> : <p className="a-muted">Nothing with status “{status}”.</p>}
      </section>
    </>
  );
}
