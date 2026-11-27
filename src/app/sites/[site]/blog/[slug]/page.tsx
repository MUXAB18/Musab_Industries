import { to } from "@/config/businesses";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadSite, meta } from "@/lib/site-page";
import { allPosts } from "@/lib/content";
import { PageHero } from "@/components/sites/Blocks";

type Props = { params: Promise<{ site: string; slug: string }> };
async function load(params: Props["params"]) {
  const s = await loadSite(params), { slug: id } = await params;
  const post = (await allPosts(s.slug)).find((p) => p.slug === id);
  if (!post) notFound();
  return { ...s, post };
}
export async function generateMetadata({ params }: Props) {
  const { post } = await load(params);
  return meta(post.title, post.excerpt, `/blog/${post.slug}`);
}
export default async function Post({ params }: Props) {
  const { slug, post } = await load(params);
  return (
    <>
      <PageHero eyebrow="Guide" title={post.title} lede={`${post.minutes} min read`} />
      <article className="s-sec"><div className="wrap narrow prose">
        {post.body.map((x, i) => <div key={i}>{x.h && <h2>{x.h}</h2>}<p>{x.p}</p></div>)}
        <div className="post-end"><Link href={to(slug, "/quote")} className="btn btn-primary">Request a quote</Link><Link href={to(slug, "/blog")} className="post-next">All guides</Link></div>
      </div></article>
    </>
  );
}
