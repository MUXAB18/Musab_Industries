import { allPages, type PageInfo } from "./pages";
import { allPageSeo, getGlobal } from "./store";
import { absolute, effective } from "./meta";
import { emptyPage, FREQUENCIES } from "./types";

const PRIORITY: Record<PageInfo["kind"], number> = { home: 0.9, page: 0.7, category: 0.8, product: 0.8, post: 0.5 };

/** Every page with its sitemap settings, included or not. */
export async function sitemapEntries() {
  const [pages, saved, g] = await Promise.all([allPages(), allPageSeo(), getGlobal()]);
  return pages.map((p) => {
    const seo = saved.get(p.path) ?? emptyPage(), e = effective(p, seo, g);
    // A page hidden from search, or one that names another as the original, does not belong in a sitemap.
    const reason = g.hideSite ? "The whole site is hidden" : e.noindex ? "Hidden from search" : absolute(e.canonical) !== p.url ? "Canonical points elsewhere" : seo.sitemap.exclude ? "Left out" : "";
    return {
      path: p.path, label: p.label, section: p.section, slug: p.slug, url: p.url, included: !reason, reason, excluded: seo.sitemap.exclude,
      priority: seo.sitemap.priority ? Number(seo.sitemap.priority) : p.path === "/" ? 1 : PRIORITY[p.kind],
      changeFrequency: (seo.sitemap.frequency || "monthly") as (typeof FREQUENCIES)[number],
    };
  });
}
