"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveBlog } from "@/app/seopanel/actions/blog";
import type { BlogData } from "@/lib/seo/blog";
import { LIMITS, buildSchema } from "@/lib/seo/types";
import { plain } from "@/lib/seo/html";
import RichText from "./RichText";
import SchemaEditor from "./SchemaEditor";
import { Checklist, Count, GooglePreview } from "./Preview";
import { useSave } from "./useSave";

export type PostForm = { id: number | null; business: string; title: string; slug: string; excerpt: string; body: string; status: string; publishAt: string; data: BlogData };
const toSlug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export default function BlogEditor({ initial, categories }: { initial: PostForm; categories: { slug: string; name: string; url: string }[] }) {
  const router = useRouter();
  const [post, setPost] = useState({ ...initial, tags: initial.data.tags.join(", ") });
  const [saved, setSaved] = useState(JSON.stringify(post));
  const dirty = JSON.stringify(post) !== saved;
  const set = <K extends keyof typeof post>(k: K, v: (typeof post)[K]) => setPost((p) => ({ ...p, [k]: v }));
  const data = <K extends keyof BlogData>(k: K, v: BlogData[K]) => setPost((p) => ({ ...p, data: { ...p.data, [k]: v } }));
  const { message, busy, submit } = useSave(dirty, async () => {
    const r = await saveBlog(JSON.stringify({ ...post, data: { ...post.data, tags: post.tags } }));
    if (r.ok && r.id) {
      const next = { ...post, id: r.id, slug: toSlug(post.slug || post.title) };
      setPost(next); setSaved(JSON.stringify(next));
      if (!post.id) router.replace(`/seopanel/blog/${r.id}?msg=${encodeURIComponent(r.message)}`); else router.refresh();
    }
    return r;
  });
  const d = post.data, category = categories.find((c) => c.slug === post.business)!;
  const slug = toSlug(post.slug || post.title), url = `${category.url}/blog/${slug || "post-address"}`;
  const text = plain(post.body), words = text ? text.split(" ").length : 0;
  const title = d.metaTitle || post.title, description = d.metaDescription || post.excerpt;
  const field = (label: string, value: string, onChange: (v: string) => void, placeholder = "") => <label>{label}<input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;
  const live = initial.status === "published";
  return (
    <div className="sp-split">
      <div>
        <section className="a-card">
          <label>Title<input value={post.title} maxLength={200} onChange={(e) => set("title", e.target.value)} /></label>
          <div className="a-row">
            <label>Category<select value={post.business} onChange={(e) => set("business", e.target.value)}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
            {field("Web address (the last part)", post.slug, (v) => set("slug", v), toSlug(post.title))}
          </div>
          <p className="a-muted a-break">{url}{live && slug !== initial.slug && " — the old address will redirect here (301)."}</p>
          <label>Excerpt (shown in the post list)<textarea rows={2} maxLength={400} value={post.excerpt} onChange={(e) => set("excerpt", e.target.value)} /></label>
          <div><p className="a-muted">{words} words · {Math.max(1, Math.round(words / 200))} min read</p><RichText label="Post text" value={post.body} onChange={(v) => set("body", v)} /></div>
        </section>
        <section className="a-card">
          <h2>Details</h2>
          <div className="a-row">{field("Topic", d.topic, (v) => data("topic", v), "For example Briefing")}{field("Tags, separated by commas", post.tags, (v) => set("tags", v))}</div>
          <div className="a-row">{field("Author", d.author, (v) => data("author", v))}</div>
          <label>About the author<textarea rows={2} value={d.authorBio} onChange={(e) => data("authorBio", e.target.value)} /></label>
          <div className="a-row">{field("Cover picture address", d.cover, (v) => data("cover", v), "From the Media Library, or https://")}{field("Cover description (alt text)", d.coverAlt, (v) => data("coverAlt", v))}</div>
          <label className="a-check"><input type="checkbox" checked={d.featured} onChange={(e) => data("featured", e.target.checked)} /> Featured: show first on the blog</label>
        </section>
        <section className="a-card">
          <h2>Search and sharing</h2>
          {field("Meta title", d.metaTitle, (v) => data("metaTitle", v), post.title)}<Count value={title} {...LIMITS.title} />
          <label>Meta description<textarea rows={2} value={d.metaDescription} placeholder={post.excerpt} onChange={(e) => data("metaDescription", e.target.value)} /></label><Count value={description} {...LIMITS.description} />
          {field("Focus keyword", d.focus, (v) => data("focus", v))}
          {field("Canonical URL (empty uses this post)", d.canonical, (v) => data("canonical", v), url)}
          {field("Share picture address (empty uses the cover)", d.shareImage, (v) => data("shareImage", v))}
          <label className="a-check"><input type="checkbox" checked={d.noindex} onChange={(e) => data("noindex", e.target.checked)} /> Hide from search results (noindex)</label>
          <h2>Extra structured data</h2>
          <SchemaEditor blocks={d.schema} onChange={(v) => data("schema", v)} pageUrl={url} />
        </section>
        <div className="sp-save">
          <p className={message && !message.ok ? "bad" : ""} role="status">{busy ? "Saving…" : message && (!message.ok || !dirty) ? message.message : dirty ? "Unsaved changes." : "Saved."}</p>
          <label>Status<select value={post.status} onChange={(e) => set("status", e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="scheduled">Scheduled</option></select></label>
          {post.status === "scheduled" && <label>Publish at, Pakistan time<input type="datetime-local" value={post.publishAt} onChange={(e) => set("publishAt", e.target.value)} /></label>}
          <button type="button" className="a-btn" disabled={!dirty || busy} onClick={() => submit()}>{post.status === "published" ? "Save and publish" : post.status === "scheduled" ? "Save and schedule" : "Save draft"}</button>
        </div>
      </div>
      <div className="sp-aside">
        <section className="a-card"><Checklist page={{ path: `/${post.business}/blog/${slug}`, title, description, focus: d.focus, image: d.shareImage || d.cover, indexable: !d.noindex, schema: d.schema.filter((b) => buildSchema(b)).length + (post.business === "clothing" ? 0 : 1) }} /></section>
        <section className="a-card"><h2>Search preview</h2><GooglePreview url={d.canonical || url} title={title} description={description} /></section>
      </div>
    </div>
  );
}
