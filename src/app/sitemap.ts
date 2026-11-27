import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { businesses, businessFromHost, mainUrl, siteUrl, SLUGS, type Slug } from "@/config/businesses";
import { allPosts } from "@/lib/content";

const entry = (url: string, priority: number) => ({ url, changeFrequency: "monthly" as const, priority });

async function section(slug: Slug) {
  const b = businesses[slug];
  const page = (path: string, priority: number) => entry(`${siteUrl(slug)}${path}`, priority);
  return [
    page("", 0.9), page("/products", 0.9), page("/quote", 0.9),
    ...b.categories.map((c) => page(`/products/category/${c.id}`, 0.8)),
    ...b.products.map((p) => page(`/products/${p.id}`, 0.8)),
    ...(slug === "clothing" ? [page("/fabrics", 0.7)] : []),
    page("/process", 0.6), page("/about", 0.6), page("/contact", 0.6), page("/blog", 0.6),
    ...(await allPosts(slug)).map((p) => page(`/blog/${p.slug}`, 0.5)),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const own = businessFromHost((await headers()).get("host"));
  if (own) return section(own);
  const here = await Promise.all(SLUGS.filter((s) => !businesses[s].domain).map(section));
  return [entry(mainUrl(), 1), ...here.flat()];
}
