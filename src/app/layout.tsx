import type { Metadata, Viewport } from "next";
import { Josefin_Sans } from "next/font/google";
import { SLUGS, mainUrl } from "@/config/businesses";
import { getFacts } from "@/lib/settings";
import Tracking, { type Area } from "@/components/Tracking";
import { ContactProvider } from "@/components/Contact";
import LayoutProvider from "@/components/seo/SiteLayouts";
import SeoOverlay from "@/components/seo/SeoOverlay";
import SiteHead from "@/components/seo/SiteHead";
import { getEdits, getGlobal, getLayouts, getTags } from "@/lib/seo/store";
import { ROOT } from "@/lib/seo/pages";
import { TRACKERS } from "@/lib/seo/site-types";
import "./globals.css";
import "./sites.css";

const josefin = Josefin_Sans({ subsets: ["latin"], variable: "--font-josefin", display: "swap" });
// Settings changed in the admin panel reach the public pages within a minute.
export const revalidate = 60;

/** Defaults for anything the SEO panel does not manage page by page. */
export async function generateMetadata(): Promise<Metadata> {
  const g = await getGlobal();
  return {
    metadataBase: new URL(mainUrl()),
    title: { default: g.title || ROOT.title, template: g.titleTemplate || "%s | Musab Industries" },
    description: g.description || ROOT.description,
    openGraph: { title: g.siteName || "Musab Industries & Co.", description: "Custom clothing, leather goods and surgical instruments from Sialkot, Pakistan.", type: "website", url: mainUrl() },
    ...(g.hideSite ? { robots: { index: false, follow: false } } : {}),
  };
}
export const viewport: Viewport = { themeColor: "#111111", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [facts, layouts, edits, tags] = await Promise.all([getFacts("clothing"), getLayouts(), getEdits(), getTags()]);
  const gtm = Object.fromEntries([...SLUGS, "group" as const].map((s) => [s, tags.gtm || process.env[`GTM_ID_${s.toUpperCase()}`] || process.env.GTM_ID || ""])) as Record<Area, string>;
  const trackers = Object.fromEntries(TRACKERS.filter((t) => t.key !== "gtm").map((t) => [t.key, tags[t.key]]));
  return (
    <html lang="en" className={josefin.variable} suppressHydrationWarning>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <LayoutProvider value={layouts}>
          <ContactProvider email={facts.email}>{children}</ContactProvider>
        </LayoutProvider>
        <SiteHead />
        <SeoOverlay edits={edits} />
        <Tracking gtm={gtm} trackers={trackers} custom={{ head: tags.head, body: tags.body }} />
      </body>
    </html>
  );
}
