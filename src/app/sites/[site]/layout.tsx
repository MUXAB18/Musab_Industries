import type { Metadata } from "next";
import Chrome from "@/components/sites/Chrome";
import "@/app/leather.css";
import "@/app/surgical.css";
import { siteUrl } from "@/config/businesses";
import { loadSite, jsonLd, type SiteParams } from "@/lib/site-page";
import { GROUP_NAME } from "@/config/businesses";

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
  const { slug, b, facts } = await loadSite(params);
  const org = { "@context": "https://schema.org", "@type": "Organization", name: b.name, legalName: GROUP_NAME, url: siteUrl(slug), email: facts.email, address: { "@type": "PostalAddress", addressLocality: "Sialkot", addressCountry: "PK" }, description: b.description };
  return (
    <Chrome slug={slug} facts={facts}>
      {children}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(org)} />
    </Chrome>
  );
}
