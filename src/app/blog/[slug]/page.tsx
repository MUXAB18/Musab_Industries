import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import ReadProgress from "@/components/ReadProgress";
import SiteFooter from "@/components/SiteFooter";
import { posts } from "@/content/posts";

export const dynamicParams = false;
export function generateStaticParams() { return posts.map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const p = posts.find((x) => x.slug === slug);
  return p ? { title: p.title, description: p.excerpt, alternates: { canonical: `/blog/${p.slug}` } } : {};
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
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
            <Link href="/blog" className="back">All guides</Link>
            <h1 id="post-h">{p.title}</h1>
            <p className="lede">{p.minutes} min read</p>
          </div>
        </section>
        <article className="screen">
          <div className="wrap narrow prose">
            {p.body.map((b, k) => (<div key={k}>{b.h && <h2>{b.h}</h2>}<p>{b.p}</p></div>))}
            <div className="post-end">
              <Link href="/#quote" className="btn btn-primary">Request a quote</Link>
              <Link href={`/blog/${next.slug}`} className="post-next">Next: {next.title}</Link>
            </div>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
