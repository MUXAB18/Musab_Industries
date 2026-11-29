import { seoMeta } from "@/lib/seo/meta";
import SeoExtras, { BuiltIn } from "@/components/seo/SeoExtras";
import type { Metadata } from "next";
import { Anton, Barlow_Condensed } from "next/font/google";
import Doors, { type Door } from "@/components/hub/Doors";
import Intro from "@/components/hub/Intro";
import { GROUP_NAME, businesses, mainUrl, siteUrl, to, SLUGS } from "@/config/businesses";
import "./hub.css";

// the leather and surgical doors speak in their own sites' lettering
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });

const condensed = Barlow_Condensed({ weight: "700", subsets: ["latin"], variable: "--font-condensed", display: "swap" });

export const generateMetadata = (): Promise<Metadata> => seoMeta("/");

const door = (slug: Door["slug"], name: Door["name"], line: string, action: string): Door =>
  ({ slug, name, line, action, href: businesses[slug].domain ? siteUrl(slug) : to(slug) });

export default function Home() {
  const doors = [
    door("clothing", ["Custom", "Clothing"], "T-shirts, hoodies, denim, uniforms and sportswear under your label.", "View clothing"),
    door("leather", ["Leather", "Goods"], "Wallets, belts and jackets made to your specification.", "View leather goods"),
    door("surgical", ["Surgical", "Instruments"], "Scissors, forceps, tweezers and holders made to order.", "View instruments"),
  ];
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Organization", name: GROUP_NAME, url: mainUrl(),
    address: { "@type": "PostalAddress", addressLocality: "Sialkot", addressCountry: "PK" },
    subOrganization: SLUGS.map((s) => ({ "@type": "Organization", name: businesses[s].name, url: siteUrl(s) })),
  };
  return (
    <>
    <div className={`hub ${anton.variable} ${condensed.variable}`}>
      <Intro />
      <header className="hub-bar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-musab-light.png" alt={GROUP_NAME} width={108} height={62} />
        <h1>What shall we make for you?</h1>
        <p>Manufacturer and exporter<br />Sialkot, Pakistan</p>
      </header>
      <main id="main" style={{ display: "contents" }}><Doors doors={doors} /></main>
      <BuiltIn path="/" id="organization" data={jsonLd} />
    </div>
    <SeoExtras path="/" />
    </>
  );
}
