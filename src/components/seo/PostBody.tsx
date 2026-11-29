import type { SitePost } from "@/lib/seo/blog";

/** A post from the SEO panel carries its own rich text; older posts are lists of headed paragraphs. */
export default function PostBody({ post }: { post: SitePost }) {
  const d = post.data;
  if (post.html === undefined) return <>{post.body.map((x, i) => <div key={i}>{x.h && <h2>{x.h}</h2>}<p>{x.p}</p></div>)}</>;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {d?.cover && <img className="post-cover" src={d.cover} alt={d.coverAlt} />}
      {/* Cleaned against an allow list before it is stored and again before it is shown. */}
      <div className="post-html" dangerouslySetInnerHTML={{ __html: post.html }} />
      {d?.author && <aside className="post-author"><b>{d.author}</b>{d.authorBio && <p>{d.authorBio}</p>}</aside>}
      {d && d.tags.length > 0 && <ul className="post-tags" aria-label="Tags">{d.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
    </>
  );
}
