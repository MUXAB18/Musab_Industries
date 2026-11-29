import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { businessFromHost, mainUrl, originUrl } from "@/config/businesses";
import { robotsRules } from "@/lib/seo/robots";

export const dynamic = "force-dynamic";
export default async function robots(): Promise<MetadataRoute.Robots> {
  const own = businessFromHost((await headers()).get("host"));
  const { rules, hidden } = await robotsRules();
  return { rules, ...(hidden ? {} : { sitemap: `${own ? originUrl(own) : mainUrl()}/sitemap.xml` }) };
}
