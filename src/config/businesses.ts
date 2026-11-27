// One config object per business. Safe to import from middleware and client code.
// MOQ, price ranges and contact details are DEFAULTS: change them in Admin > Settings.
import { products as garments } from "@/content/products";
import { leatherProducts } from "@/content/leather";
import { surgicalProducts } from "@/content/surgical";

export type Slug = "clothing" | "leather" | "surgical";
export const SLUGS: Slug[] = ["clothing", "leather", "surgical"];
export const GROUP_NAME = "Musab Industries & Co.";
export const GROUP_TAGLINE = "Manufacturer & Exporter | Leather | Clothing | Surgical | Sialkot, Pakistan";

export type CatalogProduct = {
  id: string; name: string; category: string; tagline: string;
  material: string; options: string; finishes: string[]; image?: string;
};
export type Category = { id: string; label: string; blurb: string; sub: string[] };

export type Business = {
  slug: Slug;
  name: string;
  trade: string; // short label used in titles
  domain: string; // host this site answers on, empty until bought
  headline: string;
  description: string;
  madeWhat: string; // sentence fragment: "<name> makes <madeWhat>."
  categories: Category[];
  products: CatalogProduct[];
  process: { title: string; text: string }[];
  quoteIdeas: string[];
  keywords: string[];
  defaults: { moq: number; sampleDays: number; leadWeeks: string; priceMin: number | null; priceMax: number | null };
};

const domain = (v: string | undefined) => (v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");

export const businesses: Record<Slug, Business> = {
  clothing: {
    slug: "clothing",
    name: "Musab Industries",
    trade: "Custom clothing",
    domain: domain(process.env.DOMAIN_CLOTHING),
    headline: "Custom clothing manufacturer",
    description: "Custom clothing manufacturer in Sialkot, Pakistan: t-shirts, hoodies, denim, uniforms, sportswear and private label garments for brands and retailers.",
    madeWhat: "streetwear, uniforms, sportswear and private label garments",
    categories: [
      { id: "streetwear", label: "Streetwear and casual", blurb: "T-shirts, hoodies, denim and jackets.", sub: ["T-shirt", "Hoodie", "Denim", "Jacket"] },
      { id: "uniforms", label: "Uniforms and workwear", blurb: "Corporate, healthcare and industrial uniforms.", sub: ["Blazer", "Scrubs", "Industrial"] },
      { id: "sportswear", label: "Sportswear", blurb: "Jerseys, teamwear, activewear and track sets.", sub: ["Jersey", "Team wear", "Activewear", "Track jacket", "Trousers", "Shorts"] },
    ],
    products: garments.map((g) => ({ id: g.id, name: g.name, category: g.category, tagline: g.tagline, material: `${g.fabric}, ${g.weight}`, options: g.options, finishes: g.decoration, image: `/${g.id}-front.webp` })),
    process: [
      { title: "Brief and tech pack", text: "Send a sketch, a reference garment or a full tech pack. We confirm fabric, fit and trims." },
      { title: "Pattern and sample", text: "Patternmaking and a sample in your fabric, shipped for approval before any bulk run." },
      { title: "Cutting and sewing", text: "Fabric is cut in lays, sewn and measured against the approved sample." },
      { title: "Finishing and checks", text: "Pressing, labels, packing and a final inspection on every carton lot." },
      { title: "Shipping", text: "Packed to your carton and barcode specification and dispatched with full paperwork." },
    ],
    quoteIdeas: ["Screen print", "Embroidery", "Custom labels", "Specific fabric", "Size ratio", "Target date"],
    keywords: ["custom hoodie manufacturer Pakistan", "private label clothing manufacturer", "sportswear manufacturer Sialkot"],
    defaults: { moq: 100, sampleDays: 10, leadWeeks: "4 to 6", priceMin: null, priceMax: null },
  },
  leather: {
    slug: "leather",
    name: "Musab Leather",
    trade: "Leather goods",
    domain: domain(process.env.DOMAIN_LEATHER),
    headline: "Leather goods manufacturer",
    description: "Private label leather wallets, belts and jackets made in Sialkot, Pakistan for brands, retailers and distributors in Europe.",
    madeWhat: "private label leather wallets, belts and jackets",
    categories: [
      { id: "wallets", label: "Wallets", blurb: "Bifold wallets, card holders and long wallets.", sub: ["Bifold", "Card holder", "Long wallet"] },
      { id: "belts", label: "Belts", blurb: "Dress, casual and reversible belts.", sub: ["Dress belt", "Casual belt", "Reversible"] },
      { id: "jackets", label: "Jackets", blurb: "Biker, bomber and classic leather jackets.", sub: ["Biker", "Bomber", "Classic"] },
    ],
    products: leatherProducts,
    process: [
      { title: "Brief and reference", text: "Send a sketch, a reference piece or a tech pack with leather, colour, lining and hardware." },
      { title: "Leather selection", text: "We agree the hide type, thickness, finish and colour before anything is cut." },
      { title: "Sample", text: "One sample in your specification, sent for approval before the bulk run." },
      { title: "Cutting and stitching", text: "Panels are cut, skived, stitched and edge finished against the approved sample." },
      { title: "Checks, packing and shipping", text: "Each lot is inspected, packed to your specification and dispatched with paperwork." },
    ],
    quoteIdeas: ["Logo embossing", "Gift box packaging", "Leather type", "Colour reference", "Hardware", "Target date"],
    keywords: ["private label leather wallets manufacturer", "leather belt manufacturer Pakistan", "leather jacket supplier Sialkot"],
    defaults: { moq: 100, sampleDays: 14, leadWeeks: "4 to 8", priceMin: null, priceMax: null },
  },
  surgical: {
    slug: "surgical",
    name: "Musab Surgical",
    trade: "Surgical instruments",
    domain: domain(process.env.DOMAIN_SURGICAL),
    headline: "Surgical instruments manufacturer",
    description: "Scissors, forceps, tweezers and other hand instruments made to order in Sialkot, Pakistan for distributors and buyers.",
    madeWhat: "scissors, forceps, tweezers and other hand instruments to buyer specification",
    categories: [
      { id: "scissors", label: "Scissors", blurb: "Operating, dissecting and bandage scissors.", sub: ["Operating", "Dissecting", "Bandage"] },
      { id: "forceps", label: "Forceps and tweezers", blurb: "Dressing, tissue, haemostatic forceps and tweezers.", sub: ["Tweezers", "Tissue forceps", "Haemostatic"] },
      { id: "holders", label: "Holders and retractors", blurb: "Needle holders, scalpel handles and retractors.", sub: ["Needle holder", "Scalpel handle", "Retractor"] },
    ],
    products: surgicalProducts,
    process: [
      { title: "Specification", text: "Send a catalogue number, drawing or sample with pattern, size, steel grade and finish." },
      { title: "Quotation", text: "We confirm what can be made, the minimum quantity, price and timing." },
      { title: "Sample", text: "A sample is sent for your inspection and written approval." },
      { title: "Forging, machining and finishing", text: "Instruments are shaped, fitted and finished to the approved sample." },
      { title: "Checks, packing and shipping", text: "Each lot is inspected, packed and dispatched. Regulatory duties in your market are agreed before ordering." },
    ],
    quoteIdeas: ["Drawing attached", "Steel grade", "Satin finish", "Laser marking", "Individual pouches", "Target date"],
    keywords: ["surgical scissors supplier", "tweezers manufacturer Sialkot", "surgical instruments exporter Pakistan"],
    defaults: { moq: 50, sampleDays: 21, leadWeeks: "6 to 10", priceMin: null, priceMax: null },
  },
};

export const isSlug = (v: unknown): v is Slug => typeof v === "string" && (SLUGS as string[]).includes(v);

/** A business with its own domain is served at its root; otherwise it lives under /<slug> on the main site. */
export const basePath = (slug: Slug) => (businesses[slug].domain ? "" : `/${slug}`);

/** Link to a page inside a business section: to("leather", "/products"), to("clothing", "/#quote"). */
export function to(slug: Slug, path = "/") {
  const base = basePath(slug);
  return base ? base + (path === "/" ? "" : path.replace(/^\/(?=[#?])/, "")) : path;
}

const bare = (h: string) => h.toLowerCase().split(":")[0].replace(/^www\./, "");
/** The business that owns this host, if it has a dedicated domain. */
export const businessFromHost = (host: string | null | undefined): Slug | null =>
  SLUGS.find((s) => businesses[s].domain && bare(businesses[s].domain) === bare(host ?? "")) ?? null;
/** The business a visitor is looking at, or null on the group front page. */
export function businessFromPath(host: string, pathname: string): Slug | null {
  const first = pathname.split("/")[1];
  return businessFromHost(host) ?? (isSlug(first) ? first : null);
}

/** Address of the main Musab Industries site. */
export const mainUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
/** Where pages that are not part of a section (such as unsubscribe) live for this business. */
export const originUrl = (slug: Slug) => (businesses[slug].domain ? `https://${businesses[slug].domain}` : mainUrl());
/** Public address of a business section. */
export const siteUrl = (slug: Slug) => originUrl(slug) + basePath(slug);
/** Link from a business section back to the group front page. */
export const hubHref = (slug: Slug) => (businesses[slug].domain ? mainUrl() : "/");
