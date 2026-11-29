import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/config/businesses";
import "@/app/clothing-sections.css";

const title = "Custom clothing manufacturer for brands and businesses | Musab Industries";
const description = "Musab Industries makes streetwear, uniforms, sportswear and private label garments from your tech pack. Samples first, then bulk runs. Request a quote.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl("clothing")),
  title: { absolute: title, template: "%s | Musab Industries" },
  description,
  openGraph: { title: "Musab Industries", description: "Custom clothing manufacturing for brands, teams and businesses.", type: "website", url: siteUrl("clothing") },
};
export const viewport: Viewport = { themeColor: "#0a1b36", width: "device-width", initialScale: 1 };

export default function ClothingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
