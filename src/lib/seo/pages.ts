// Every public page the SEO panel manages, with the values it has before anyone changes it.
import { cache } from "react";
import { GROUP_NAME, SLUGS, businesses, mainUrl, siteUrl, type Slug } from "@/config/businesses";
import { getProducts } from "@/lib/catalog";
import { productCopies } from "@/lib/content";
import { getFacts } from "@/lib/settings";
import { sitePosts } from "./blog";

export type PageInfo = {
  path: string; label: string; section: string; slug: Slug | null; url: string;
  kind: "home" | "page" | "category" | "product" | "post";
  /** The title without the brand ending; home pages carry their whole title. */
  title: string; fullTitle: string; description: string;
  image: string; canonical: string; noindex: boolean;
  /** Structured data the page already has, which the panel can switch off. */
  builtIn: string[];
};

export const SECTIONS = ["Main", ...SLUGS.map((s) => businesses[s].trade), "Product types", "Products", "Blog"];
const ROOT = {
  title: `${GROUP_NAME} | Manufacturer and exporter, Sialkot`,
  description: "Musab Industries & Co. makes custom clothing, leather goods and surgical instruments in Sialkot, Pakistan, for business buyers.",
};
const CLOTHING: Record<string, [label: string, title: string, description: string]> = {
  "": ["Home", "Custom clothing manufacturer for brands and businesses | Musab Industries", "Musab Industries makes streetwear, uniforms, sportswear and private label garments from your tech pack. Samples first, then bulk runs. Request a quote."],
  "/products": ["Products", "Products", "T-shirts, hoodies, denim and leather jackets, blazers, scrubs, work jackets, jerseys, team wear, track suits and shorts, made to your design by Musab Industries."],
  "/fabrics": ["Fabrics", "Fabrics", "Jersey, piqué, French terry, fleece, rib, poly mesh, twill, denim and ripstop. Compare weight, breathability, warmth and decoration options before you order."],
  "/about": ["About us", "About us", "Musab Industries makes streetwear, uniforms, sportswear and private label garments from sample to shipped cartons."],
  "/blog": ["Guides", "Guides", "Practical guides on tech packs, fabrics and decoration from a custom clothing manufacturer."],
};

const section = cache(async (slug: Slug): Promise<PageInfo[]> => {
  const b = businesses[slug], name = b.trade;
  const [products, posts, facts] = await Promise.all([getProducts(slug), sitePosts(slug), getFacts(slug)]);
  const make = (rest: string, label: string, title: string, description: string, over: Partial<PageInfo> = {}): PageInfo => ({
    path: `/${slug}${rest}`, url: `${siteUrl(slug)}${rest}`, slug, section: name, kind: "page", label, title, fullTitle: `${title} | ${b.name}`, description,
    image: "", canonical: "", noindex: false, builtIn: slug === "clothing" && rest in CLOTHING ? [] : ["organization"], ...over,
  });
  const known = (rest: string, over: Partial<PageInfo> = {}) => make(rest, CLOTHING[rest][0], CLOTHING[rest][1], CLOTHING[rest][2], over);
  const home = slug === "clothing"
    ? known("", { kind: "home", fullTitle: CLOTHING[""][1], builtIn: ["organization", "faq"] })
    : make("", "Home", `${b.headline} in Sialkot, Pakistan | ${b.name}`, b.description, { kind: "home", fullTitle: `${b.headline} in Sialkot, Pakistan | ${b.name}` });
  const listing = slug === "clothing" ? [known("/products"), known("/fabrics"), known("/about"), known("/blog")] : [
    make("/products", "Products", "Products", `${products.map((p) => p.name).join(", ")}. Made to order in Sialkot, Pakistan.`),
    make("/about", "About", "About the factory", `${b.name} makes ${b.madeWhat} in Sialkot, Pakistan.`),
    make("/blog", "Blog", "Blog", `Buyer guides from ${b.name}.`),
  ];
  const copies = await productCopies(slug);
  return [
    home, ...listing,
    make("/process", "Process", "Production process", `How an order moves at ${b.name}: from brief and sample to packed cartons.`),
    make("/contact", "Contact", "Contact", `Contact ${b.name} in Sialkot, Pakistan about ${b.madeWhat}.`),
    make("/quote", "Request a quote", "Request a quote", `Request a quote from ${b.name}. Minimum order ${facts.moq} pieces.`),
    ...b.categories.map((c) => make(`/products/category/${c.id}`, c.label, `${c.label} manufacturer`, `${c.blurb} Private label and made to order by ${b.name} in Sialkot, Pakistan.`, { kind: "category", section: "Product types", builtIn: ["organization", "breadcrumbs"] })),
    ...products.map((p) => make(`/products/${p.id}`, p.name, copies.get(p.id)?.title || `${p.name} manufacturer`, copies.get(p.id)?.excerpt || `${p.name} made to order by ${b.name} in Sialkot, Pakistan. ${p.tagline}`,
      { kind: "product", section: "Products", image: p.image ?? "", builtIn: ["organization", "product", "breadcrumbs"] })),
    ...posts.map((p) => {
      const d = p.data, over: Partial<PageInfo> = { kind: "post", section: "Blog", builtIn: slug === "clothing" ? [] : ["organization"], image: d?.shareImage || d?.cover || "", canonical: d?.canonical ?? "", noindex: !!d?.noindex };
      return make(`/blog/${p.slug}`, p.title, d?.metaTitle || p.title, d?.metaDescription || p.excerpt, over);
    }),
  ];
});

const front = (): PageInfo => ({ path: "/", url: mainUrl(), slug: null, section: "Main", kind: "home", label: "Front page", title: ROOT.title, fullTitle: ROOT.title, description: ROOT.description, image: "", canonical: "", noindex: false, builtIn: ["organization"] });
export const allPages = cache(async (): Promise<PageInfo[]> => [front(), ...(await Promise.all(SLUGS.map(section))).flat()]);
export const findPage = cache(async (path: string) => {
  const slug = SLUGS.find((s) => path === `/${s}` || path.startsWith(`/${s}/`));
  if (path === "/") return front();
  return slug ? (await section(slug)).find((p) => p.path === path) ?? null : null;
});
export { ROOT };
