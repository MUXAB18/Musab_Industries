import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { businessFromHost, mainUrl, originUrl } from "@/config/businesses";
export default async function robots(): Promise<MetadataRoute.Robots> {
  const own = businessFromHost((await headers()).get("host"));
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/unsubscribe"] }, sitemap: `${own ? originUrl(own) : mainUrl()}/sitemap.xml` };
}
