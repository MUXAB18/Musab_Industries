import type { Metadata, Viewport } from "next";
import { Josefin_Sans } from "next/font/google";
import { SLUGS, GROUP_NAME, mainUrl } from "@/config/businesses";
import { getFacts } from "@/lib/settings";
import Tracking, { type Area } from "@/components/Tracking";
import { ContactProvider } from "@/components/Contact";
import "./globals.css";
import "./sites.css";

const josefin = Josefin_Sans({ subsets: ["latin"], variable: "--font-josefin", display: "swap" });
// Settings changed in the admin panel reach the public pages within a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL(mainUrl()),
  title: { default: `${GROUP_NAME} | Manufacturer and exporter, Sialkot`, template: "%s | Musab Industries" },
  description: "Musab Industries & Co. makes custom clothing, leather goods and surgical instruments in Sialkot, Pakistan, for business buyers.",
  openGraph: { title: GROUP_NAME, description: "Custom clothing, leather goods and surgical instruments from Sialkot, Pakistan.", type: "website", url: mainUrl() },
};
export const viewport: Viewport = { themeColor: "#111111", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const facts = await getFacts("clothing");
  const gtm = Object.fromEntries([...SLUGS, "group" as const].map((s) => [s, process.env[`GTM_ID_${s.toUpperCase()}`] || process.env.GTM_ID || ""])) as Record<Area, string>;
  return (
    <html lang="en" className={josefin.variable}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <ContactProvider email={facts.email}>{children}</ContactProvider>
        <Tracking gtm={gtm} />
      </body>
    </html>
  );
}
