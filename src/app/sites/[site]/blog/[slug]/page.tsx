import { to } from "@/config/businesses";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadSite } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import LeatherPage from "@/components/sites/leather/Page";
import LeatherPageHero from "@/components/sites/leather/PageHero";
import SurgicalPage from "@/components/sites/surgical/Page";
import SurgicalPageHero from "@/components/sites/surgical/PageHero";
import PostBody from "@/components/seo/PostBody";
import { sitePosts as allPosts } from "@/lib/seo/blog";
import { PageHero } from "@/components/sites/Blocks";

type Props = { params: Promise<{ site: string; slug: string }> };
async function load(params: Props["params"]) {
  const s = await loadSite(params), { slug: id } = await params;
  const post = (await allPosts(s.slug)).find((p) => p.slug === id);
  if (!post) notFound();
  return { ...s, post };
}
export async function generateMetadata({ params }: Props) {
  const { slug, post } = await load(params);
  return seoMeta(`/${slug}/blog/${post.slug}`);
}
export default async function Post({ params }: Props) {
  const { slug, post } = await load(params);
  if (slug === "leather")
    return (
      <LeatherPage>
        <LeatherPageHero title={post.title} lede={`${post.minutes} min read`} />
        <article className="ls-sec"><div className="wrap narrow prose">
          <PostBody post={post} />
          <div className="post-end"><Link href={to(slug, "/quote")} className="ls-pill solid">Request a quote</Link><Link href={to(slug, "/blog")} className="post-next">All guides</Link></div>
        </div></article>
        <SeoExtras path={`/${slug}/blog/${post.slug}`} />
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <SurgicalPageHero title={post.title} lede={`${post.minutes} min read`} />
        <article className="ss-sec ss-white"><div className="wrap narrow prose">
          <PostBody post={post} />
          <div className="post-end"><Link href={to(slug, "/quote")} className="ss-pill solid">Request a quote</Link><Link href={to(slug, "/blog")} className="post-next">All guides</Link></div>
        </div></article>
        <SeoExtras path={`/${slug}/blog/${post.slug}`} />
      </SurgicalPage>
    );
  return (
    <>
      <PageHero eyebrow="Guide" title={post.title} lede={`${post.minutes} min read`} />
      <article className="s-sec"><div className="wrap narrow prose">
        <PostBody post={post} />
        <div className="post-end"><Link href={to(slug, "/quote")} className="btn btn-primary">Request a quote</Link><Link href={to(slug, "/blog")} className="post-next">All guides</Link></div>
      </div></article>
      <SeoExtras path={`/${slug}/blog/${post.slug}`} />
    </>
  );
}
