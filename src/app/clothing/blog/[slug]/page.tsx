import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import PostBody from "@/components/seo/PostBody";
import { to } from "@/config/businesses";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import ReadProgress from "@/components/ReadProgress";
import SiteFooter from "@/components/SiteFooter";
import { sitePosts as allPosts } from "@/lib/seo/blog";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return seoMeta(`/clothing/blog/${(await params).slug}`);
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const posts = await allPosts("clothing");
  const i = posts.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const p = posts[i], next = posts[(i + 1) % posts.length];
  return (
    <>
      <ReadProgress />
      <Header />
      <main id="main">
        <section className="page-hero dark" aria-labelledby="post-h">
          <div className="wrap narrow">
            <Link href={to("clothing", "/blog")} className="back">All guides</Link>
            <h1 id="post-h">{p.title}</h1>
            <p className="lede">{p.minutes} min read</p>
          </div>
        </section>
        <article className="screen">
          <div className="wrap narrow prose">
            <PostBody post={p} />
            <div className="post-end">
              <Link href={to("clothing", "/#quote")} className="btn btn-primary">Request a quote</Link>
              <Link href={to("clothing", `/blog/${next.slug}`)} className="post-next">Next: {next.title}</Link>
            </div>
          </div>
        </article>
        <SeoExtras path={`/clothing/blog/${p.slug}`} />
      </main>
      <SiteFooter />
    </>
  );
}
