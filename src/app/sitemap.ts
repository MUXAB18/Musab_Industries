import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { posts } from "@/content/posts";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, lastModified: new Date(), changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/about`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.6 },
    { url: `${site.url}/blog`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    ...posts.map((p) => ({ url: `${site.url}/blog/${p.slug}`, lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.5 })),
  ];
}
