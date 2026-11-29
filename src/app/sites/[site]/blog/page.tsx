import { to } from "@/config/businesses";
import Link from "next/link";
import { loadSite, type SiteParams } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import LeatherPage from "@/components/sites/leather/Page";
import { BlogView } from "@/components/sites/leather/Inner";
import SurgicalPage from "@/components/sites/surgical/Page";
import * as Surgical from "@/components/sites/surgical/Inner";
import { sitePosts as allPosts } from "@/lib/seo/blog";
import { PageHero } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  return seoMeta(`/${(await loadSite(params)).slug}/blog`);
}
export default async function Blog({ params }: SiteParams) {
  const { slug } = await loadSite(params);
  const posts = await allPosts(slug);
  if (slug === "leather")
    return (
      <LeatherPage>
        <BlogView posts={posts} />
        <SeoExtras path={`/${slug}/blog`} />
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <Surgical.BlogView posts={posts} />
        <SeoExtras path={`/${slug}/blog`} />
      </SurgicalPage>
    );
  return (
    <>
      <PageHero eyebrow="Blog" title="Buyer guides" />
      <section className="s-sec">
        <div className="wrap">
          {posts.length === 0 ? <p className="lede">The first guides are on their way. In the meantime, <Link className="link-draw" href={to(slug, "/quote")}>tell us what you need</Link>.</p> : (
            <ul className="post-list">{posts.map((p, i) => <li key={p.slug}><Link className="post-row" href={to(slug, `/blog/${p.slug}`)}><span className="post-n">{String(i + 1).padStart(2, "0")}</span><span className="post-main"><b>{p.title}</b><span>{p.excerpt}</span></span><span className="post-meta">{p.minutes} min read</span><span aria-hidden="true">→</span></Link></li>)}</ul>
          )}
        </div>
      </section>
      <SeoExtras path={`/${slug}/blog`} />
    </>
  );
}
