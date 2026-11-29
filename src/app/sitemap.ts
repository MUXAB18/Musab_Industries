import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { businesses, businessFromHost, SLUGS } from "@/config/businesses";
import { sitemapEntries } from "@/lib/seo/sitemap";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const own = businessFromHost((await headers()).get("host"));
  // A category with its own domain lists its pages there and nowhere else.
  const here = (await sitemapEntries()).filter((e) => (own ? e.slug === own : !e.slug || !businesses[e.slug].domain));
  return here.filter((e) => e.included).map(({ url, priority, changeFrequency }) => ({ url, priority, changeFrequency }));
}
