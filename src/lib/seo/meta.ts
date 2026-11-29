// The head of each public page: built-in values, then whatever the SEO panel changed.
import type { Metadata } from "next";
import { mainUrl } from "@/config/businesses";
import { findPage, type PageInfo } from "./pages";
import { getGlobal, getPageSeo } from "./store";
import type { PageSeo } from "./types";
import type { Global } from "./site-types";

/** Pictures and links in the head must be complete addresses. */
export const absolute = (u: string) => (u.startsWith("/") ? `${mainUrl()}${u}` : u);

/** What a page really says, used by the page itself and by every list and report in the panel. */
export function effective(page: PageInfo, seo: PageSeo, g: Global) {
  const templated = page.kind !== "home" && g.titleTemplate ? g.titleTemplate.replace("%s", page.title) : page.fullTitle;
  const title = seo.title || (page.path === "/" && g.title ? g.title : templated);
  const description = seo.description || (page.path === "/" && g.description ? g.description : page.description);
  const image = seo.og.image || page.image || g.shareImage;
  const noindex = g.hideSite || seo.robots.noindex || page.noindex;
  const canonical = seo.canonical || page.canonical || page.url;
  const schema = page.builtIn.filter((k) => !seo.hiddenSchema.includes(k)).length + seo.schema.filter((b) => b.enabled).length;
  return { path: page.path, title, description, image, noindex, canonical, focus: seo.focus, indexable: !noindex, schema };
}

export async function seoMeta(path: string): Promise<Metadata> {
  const page = await findPage(path);
  if (!page) return {};
  const [seo, g] = await Promise.all([getPageSeo(path), getGlobal()]);
  const e = effective(page, seo, g), r = seo.robots;
  const image = e.image ? [{ url: absolute(e.image), ...(seo.og.alt ? { alt: seo.og.alt } : {}) }] : [];
  const images = [...image, ...(seo.pinterest ? [{ url: absolute(seo.pinterest) }] : [])];
  const keywords = [seo.focus, ...seo.keywords.split(",")].map((k) => k.trim()).filter(Boolean);
  const type = seo.og.type || (page.kind === "post" ? "article" : "website");
  const xImage = seo.x.image || e.image;
  return {
    metadataBase: new URL(mainUrl()),
    title: { absolute: e.title },
    description: e.description,
    ...(keywords.length || (path === "/" && g.keywords) ? { keywords: keywords.length ? keywords : g.keywords } : {}),
    alternates: { canonical: absolute(e.canonical), ...(seo.hreflang.length ? { languages: Object.fromEntries(seo.hreflang.map((h) => [h.lang, absolute(h.url)])) } : {}) },
    openGraph: {
      title: seo.og.title || e.title, description: seo.og.description || e.description, url: absolute(e.canonical), images,
      siteName: g.siteName || "Musab Industries",
      ...(type === "article" ? { type: "article" as const, publishedTime: seo.article.published || undefined, modifiedTime: seo.article.modified || undefined, authors: seo.article.author ? [seo.article.author] : undefined, section: seo.article.section || undefined } : { type: "website" as const }),
    },
    twitter: {
      card: (seo.x.card || (xImage ? "summary_large_image" : "summary")) as "summary" | "summary_large_image",
      title: seo.x.title || seo.og.title || e.title, description: seo.x.description || seo.og.description || e.description,
      ...(xImage ? { images: [absolute(xImage)] } : {}), ...(g.xHandle ? { site: g.xHandle } : {}),
    },
    robots: {
      index: !e.noindex, follow: !(g.hideSite || r.nofollow),
      ...(r.noarchive ? { noarchive: true } : {}), ...(r.nosnippet ? { nosnippet: true } : {}),
      ...(r.maxSnippet ? { "max-snippet": Number(r.maxSnippet) } : {}),
      ...(r.maxImagePreview ? { "max-image-preview": r.maxImagePreview as "none" | "standard" | "large" } : {}),
    },
  };
}
