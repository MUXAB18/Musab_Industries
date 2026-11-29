import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import type { Metadata } from "next";
import Reveal from "@/components/Reveal";
import BlogIndex from "@/components/BlogIndex";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import { sitePosts as allPosts } from "@/lib/seo/blog";

export const generateMetadata = () => seoMeta("/clothing/blog");

export default async function Blog() {
  const posts = await allPosts("clothing");
  return (
    <>
      <Header />
      <main id="main">
        <section className="blog-hero dark" aria-labelledby="blog-h">
          <Reveal className="wrap">
            <p className="eyebrow rv-i">Guides</p>
            <h1 id="blog-h">
              <span className="mask"><span style={{ "--d": ".1s" } as React.CSSProperties}>Notes from</span></span>
              <span className="mask"><span style={{ "--d": ".25s" } as React.CSSProperties}>the factory floor</span></span>
            </h1>
            <svg className="ah-thread" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22 C 150 4, 300 40, 450 22 S 750 4, 900 22 S 1100 38, 1200 18" /></svg>
            <p className="lede rv-i" style={{ "--d": ".6s" } as React.CSSProperties}>Plain-language guides to help you brief, specify and order custom clothing.</p>
          </Reveal>
        </section>
        <section className="blog-body">
          <div className="wrap">
            <BlogIndex posts={posts.map(({ slug, topic, title, excerpt, minutes }) => ({ slug, topic, title, excerpt, minutes }))} />
          </div>
        </section>
        <SeoExtras path="/clothing/blog" />
      </main>
      <SiteFooter />
    </>
  );
}
