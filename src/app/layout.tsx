import type { Metadata, Viewport } from "next";
import { Josefin_Sans } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

const josefin = Josefin_Sans({ subsets: ["latin"], variable: "--font-josefin", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Custom clothing manufacturer for brands and businesses | Musab Clothing Industries", template: "%s | Musab Clothing Industries" },
  description: "Musab Clothing Industries makes streetwear, uniforms, sportswear and private label garments from your tech pack. Samples first, then bulk runs. Request a quote.",
  openGraph: { title: "Musab Clothing Industries", description: "Custom clothing manufacturing for brands, teams and businesses.", type: "website", url: site.url },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { themeColor: "#0a1b36", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={josefin.variable}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
