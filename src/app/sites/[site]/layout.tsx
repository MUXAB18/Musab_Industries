import type { Metadata } from "next";
import Chrome from "@/components/sites/Chrome";
import "@/app/leather.css";
import "@/app/leather-sections.css";
import "@/app/surgical.css";
import "@/app/surgical-sections.css";
import "@/app/clothing-sections.css";
import { siteUrl } from "@/config/businesses";
import { loadSite, type SiteParams } from "@/lib/site-page";

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  const { slug, b } = await loadSite(params);
  return {
    metadataBase: new URL(siteUrl(slug)),
    title: { absolute: `${b.headline} in Sialkot, Pakistan | ${b.name}`, template: `%s | ${b.name}` },
    description: b.description,
    openGraph: { title: b.name, description: b.description, url: siteUrl(slug), type: "website", siteName: b.name },
  };
}

export default async function SiteLayout({ children, params }: { children: React.ReactNode } & SiteParams) {
  const { slug, facts } = await loadSite(params);
  return <Chrome slug={slug} facts={facts}>{children}</Chrome>;
}
