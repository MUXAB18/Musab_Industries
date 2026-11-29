import Link from "next/link";
import { requireSeo } from "@/lib/seo/auth";
import { cleanBlogData, isLive, listBlog, readMinutes } from "@/lib/seo/blog";
import { categoryName } from "@/lib/categories";
import { to, type Slug } from "@/config/businesses";
import { posts as builtIn } from "@/content/posts";
import { blogAction, importBlog } from "../../actions/blog";
import Submit from "@/components/admin/Submit";
import Icon from "@/components/admin/icons";
import { Flash, Title, fmt } from "@/components/admin/ui";

export default async function Blog({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; msg?: string; error?: string }> }) {
  await requireSeo();
  const p = await searchParams, q = p.q ?? "", status = ["published", "scheduled", "draft"].includes(p.status ?? "") ? p.status! : "";
  const all = (await listBlog()).map((r) => ({ ...r, state: isLive(r.post) ? "published" : r.post.status, data: cleanBlogData(r.post.data) }));
  const shown = all.filter((r) => (!status || r.state === status) && (!q || `${r.post.title} ${r.post.slug} ${r.data.topic} ${r.data.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  const missing = builtIn.filter((b) => !all.some((r) => r.slug === "clothing" && r.post.slug === b.slug)).length;
  return (
    <>
      <Title actions={<div className="d-top"><form action={importBlog}><Submit className="a-btn ghost">Import built-in posts</Submit></form><Link href="/seopanel/blog/new" className="a-btn"><Icon name="plus" size={18} />New post</Link></div>}>Blog Manager</Title>
      <Flash q={p} />
      {missing > 0 && all.length === 0 && <p className="a-flash">The website shows {builtIn.length} built-in posts. Import them to edit them here.</p>}
      <nav className="a-tabs small" aria-label="Status">{[["", "All"], ["published", "Published"], ["scheduled", "Scheduled"], ["draft", "Drafts"]].map(([v, t]) => <Link key={v} href={`/seopanel/blog?${new URLSearchParams({ ...(v ? { status: v } : {}), ...(q ? { q } : {}) })}`} aria-current={status === v ? "page" : undefined}>{t} ({all.filter((r) => !v || r.state === v).length})</Link>)}</nav>
      <form className="a-card a-filters" key={`${q}-${status}`}>{status && <input type="hidden" name="status" value={status} />}<label className="a-grow">Search<input name="q" type="search" defaultValue={q} placeholder="Title, address, topic or tag" /></label><button className="a-btn">Search</button></form>
      <section className="a-card">
        {shown.length ? <div className="a-scroll"><table><thead><tr><th>Post</th><th>Category</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead><tbody>
          {shown.map(({ post, slug, state, data }) => (
            <tr key={post.id}>
              <td><Link href={`/seopanel/blog/${post.id}`}>{post.title}</Link>{data.featured && <> <span className="a-badge s-new">Featured</span></>}<br /><span className="a-muted">{[data.topic, `${readMinutes(post.body)} min read`].filter(Boolean).join(" · ")}</span></td>
              <td>{categoryName(slug)}</td><td><span className={`a-badge s-${state}`}>{state[0].toUpperCase() + state.slice(1)}</span></td><td>{fmt(post.publishAt ?? post.updatedAt)}</td>
              <td><form action={blogAction} className="a-row"><input type="hidden" name="id" value={post.id} />
                {state === "published" ? <><Submit className="a-btn ghost" name="intent" value="unpublish">Unpublish</Submit><a className="a-btn ghost" href={`${to(slug as Slug)}/blog/${post.slug}`} target="_blank" rel="noreferrer">View</a></> : <Submit className="a-btn ghost" name="intent" value="publish" confirm="Publish this post now?">Publish</Submit>}
                <Submit className="a-btn danger" name="intent" value="delete" confirm={`Delete “${post.title}” for good?`}>Delete</Submit>
              </form></td>
            </tr>
          ))}
        </tbody></table></div> : <p className="a-muted">{all.length ? "No posts match." : "No posts here yet."}</p>}
      </section>
    </>
  );
}
