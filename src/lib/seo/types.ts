// Shapes, limits and rules shared by the SEO panel and the website. Safe to import in the browser.

export const LIMITS = { title: { min: 30, max: 60 }, description: { min: 70, max: 160 } };
export const ROBOT_FLAGS = ["noindex", "nofollow", "noarchive", "nosnippet"] as const;
export const IMAGE_PREVIEW = ["", "none", "standard", "large"] as const;
export const FREQUENCIES = ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"] as const;

export type Tag = { attr: "name" | "property"; key: string; content: string };
export type SchemaBlock = { id: string; type: string; enabled: boolean; fields: Record<string, unknown>; raw: string | null };
export type PageSeo = {
  title: string; description: string; focus: string; keywords: string; canonical: string; hreflang: { lang: string; url: string }[];
  og: { title: string; description: string; image: string; alt: string; type: string };
  article: { published: string; modified: string; author: string; section: string };
  pinterest: string;
  x: { card: string; title: string; description: string; image: string };
  schema: SchemaBlock[]; hiddenSchema: string[];
  robots: { noindex: boolean; nofollow: boolean; noarchive: boolean; nosnippet: boolean; maxSnippet: string; maxImagePreview: string };
  extra: string; meta: Tag[];
  sitemap: { exclude: boolean; priority: string; frequency: string };
  notes: string;
};
export const emptyPage = (): PageSeo => ({
  title: "", description: "", focus: "", keywords: "", canonical: "", hreflang: [],
  og: { title: "", description: "", image: "", alt: "", type: "" },
  article: { published: "", modified: "", author: "", section: "" }, pinterest: "",
  x: { card: "", title: "", description: "", image: "" }, schema: [], hiddenSchema: [],
  robots: { noindex: false, nofollow: false, noarchive: false, nosnippet: false, maxSnippet: "", maxImagePreview: "" },
  extra: "", meta: [], sitemap: { exclude: false, priority: "", frequency: "" }, notes: "",
});

// ---- Cleaning anything that arrives from a form or an imported file ---------------------------

type Rec = Record<string, unknown>;
export const rec = (v: unknown): Rec => (v && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : {});
export const line = (v: unknown, max = 300) => (typeof v === "string" ? v.replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : "");
export const block = (v: unknown, max = 4000) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "");
export const list = <T,>(v: unknown, map: (x: unknown) => T | null, max = 100): T[] =>
  (Array.isArray(v) ? v.slice(0, max).map(map).filter((x): x is T => x !== null) : []);

/** An address that is safe to put in a link or a picture: this site, the web, email or phone. Anything else becomes empty. */
export function safeUrl(v: unknown, max = 1000) {
  const u = line(v, max);
  if (!u || /[\u0000-\u001f\\<>"]/.test(u)) return "";
  if (/^(https?:\/\/|mailto:|tel:)[^\s]+$/i.test(u)) return u;
  return /^(\/(?!\/)|#)[^\s]*$/.test(u) ? u : "";
}
export const webUrl = (v: unknown) => { const u = safeUrl(v); return /^(https?:\/\/|\/)/i.test(u) ? u : ""; };
export const metaTag = (v: unknown): Tag | null => {
  const t = rec(v), key = line(t.key, 100), content = line(t.content, 600);
  return /^[A-Za-z0-9_:.-]+$/.test(key) && content ? { attr: t.attr === "property" ? "property" : "name", key, content } : null;
};

/** `html` cleans rich text; the browser passes it through and the server sanitises. */
export function cleanPage(input: unknown, html: (s: string) => string = (s) => s): PageSeo {
  const p = rec(input), og = rec(p.og), a = rec(p.article), x = rec(p.x), r = rec(p.robots), s = rec(p.sitemap);
  const snippet = line(r.maxSnippet, 6), priority = line(s.priority, 4);
  return {
    title: line(p.title, 200), description: line(p.description, 400), focus: line(p.focus, 100), keywords: line(p.keywords, 400), canonical: webUrl(p.canonical),
    hreflang: list(p.hreflang, (v) => { const h = rec(v), lang = line(h.lang, 12), url = webUrl(h.url); return /^(x-default|[a-z]{2,3}(-[A-Za-z0-9]{2,4})?)$/.test(lang) && url ? { lang, url } : null; }, 40),
    og: { title: line(og.title, 200), description: line(og.description, 400), image: webUrl(og.image), alt: line(og.alt, 200), type: ["website", "article", "product"].includes(String(og.type)) ? String(og.type) : "" },
    article: { published: line(a.published, 25), modified: line(a.modified, 25), author: line(a.author, 100), section: line(a.section, 100) },
    pinterest: webUrl(p.pinterest),
    x: { card: ["summary", "summary_large_image"].includes(String(x.card)) ? String(x.card) : "", title: line(x.title, 200), description: line(x.description, 400), image: webUrl(x.image) },
    schema: list(p.schema, cleanBlock, 30), hiddenSchema: list(p.hiddenSchema, (v) => line(v, 40) || null, 20),
    robots: { noindex: !!r.noindex, nofollow: !!r.nofollow, noarchive: !!r.noarchive, nosnippet: !!r.nosnippet, maxSnippet: /^-?\d{1,5}$/.test(snippet) ? snippet : "", maxImagePreview: (IMAGE_PREVIEW as readonly string[]).includes(String(r.maxImagePreview)) ? String(r.maxImagePreview) : "" },
    extra: html(block(p.extra, 60_000)), meta: list(p.meta, metaTag, 30),
    sitemap: { exclude: !!s.exclude, priority: /^(0(\.\d)?|1(\.0)?)$/.test(priority) ? priority : "", frequency: (FREQUENCIES as readonly string[]).includes(String(s.frequency)) ? String(s.frequency) : "" },
    notes: block(p.notes, 4000),
  };
}
export const isEmptyPage = (p: PageSeo) => JSON.stringify(p) === JSON.stringify(emptyPage());

// ---- Structured data -------------------------------------------------------------------------

export type Field = { key: string; label: string; kind?: "text" | "long" | "lines" | "rows"; of?: Field[] };
const f = (key: string, label: string, kind?: Field["kind"], of?: Field[]): Field => ({ key, label, kind, of });
const name = f("name", "Name"), description = f("description", "Description", "long"), url = f("url", "Address (URL)"), image = f("image", "Picture address");

export const SCHEMA_TYPES: Record<string, { label: string; fields: Field[]; note?: string }> = {
  faq: { label: "FAQ", fields: [f("items", "Questions", "rows", [f("q", "Question"), f("a", "Answer", "long")])] },
  breadcrumbs: { label: "Breadcrumbs", fields: [f("items", "Steps", "rows", [name, url])] },
  service: { label: "Service", fields: [name, description, f("provider", "Provider"), f("areaServed", "Area served")] },
  localbusiness: { label: "Local business", fields: [name, f("telephone", "Phone"), f("email", "Email"), f("street", "Street"), f("city", "City"), f("region", "Region"), f("postalCode", "Postal code"), f("country", "Country code"), f("priceRange", "Price range"), url, image] },
  organization: { label: "Organization", fields: [name, url, f("logo", "Logo address"), description, f("sameAs", "Other profiles, one per line", "lines")] },
  article: { label: "Article", fields: [f("headline", "Headline"), description, image, f("author", "Author"), f("datePublished", "Published (YYYY-MM-DD)"), f("dateModified", "Changed (YYYY-MM-DD)")] },
  product: { label: "Product", fields: [name, description, image, f("brand", "Brand"), f("sku", "Product code"), f("price", "Price (number only)"), f("currency", "Currency, e.g. USD")] },
  reviews: { label: "Reviews rating", note: "Add only real reviews that visitors can read on the page. Search engines penalise invented ratings.", fields: [f("itemName", "What is rated"), f("ratingValue", "Average rating"), f("reviewCount", "Number of reviews"), f("bestRating", "Highest possible rating")] },
  howto: { label: "How-to", fields: [name, description, f("steps", "Steps", "rows", [name, f("text", "Instructions", "long")])] },
  event: { label: "Event", fields: [name, description, f("startDate", "Starts (YYYY-MM-DD)"), f("endDate", "Ends (YYYY-MM-DD)"), f("location", "Place"), url] },
  video: { label: "Video", fields: [name, description, f("thumbnailUrl", "Preview picture address"), f("uploadDate", "Uploaded (YYYY-MM-DD)"), f("contentUrl", "Video file address"), f("embedUrl", "Player address")] },
  webpage: { label: "Web page", fields: [name, description, url] },
  website: { label: "Website + search", fields: [name, url, f("searchUrl", "Search address with {search_term_string}")] },
  custom: { label: "Custom JSON", fields: [] },
};

export function cleanBlock(input: unknown): SchemaBlock | null {
  const b = rec(input), type = line(b.type, 40);
  if (!SCHEMA_TYPES[type]) return null;
  const take = (fields: Field[], from: Rec): Rec => Object.fromEntries(fields.map((x) => [x.key,
    x.kind === "rows" ? list(from[x.key], (v) => { const row = take(x.of!, rec(v)); return Object.values(row).some(Boolean) ? row : null; }, 50) : x.kind === "long" || x.kind === "lines" ? block(from[x.key]) : line(from[x.key], 1000)]));
  return { id: line(b.id, 40) || Math.random().toString(36).slice(2, 10), type, enabled: b.enabled !== false, fields: take(SCHEMA_TYPES[type].fields, rec(b.fields)), raw: typeof b.raw === "string" && b.raw.trim() ? b.raw.slice(0, 20_000) : null };
}

const some = (o: Rec) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined && v !== null && !(Array.isArray(v) && !v.length)));
/** The JSON-LD for one block, or null when it is switched off, empty or its raw JSON does not parse. */
export function buildSchema(b: SchemaBlock): object | null {
  if (!b.enabled) return null;
  if (b.raw !== null || b.type === "custom") {
    try { const v = JSON.parse(b.raw ?? "") as unknown; return v && typeof v === "object" ? (v as object) : null; } catch { return null; }
  }
  const v = b.fields as Record<string, string>, rows = (k: string) => (Array.isArray(b.fields[k]) ? (b.fields[k] as Record<string, string>[]) : []);
  const lines = (s = "") => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const org = (n: string) => (n ? { "@type": "Organization", name: n } : undefined);
  const make = (type: string, rest: Rec) => { const body = some(rest); return Object.keys(body).length ? { "@context": "https://schema.org", "@type": type, ...body } : null; };
  switch (b.type) {
    case "faq": return make("FAQPage", { mainEntity: rows("items").filter((r) => r.q && r.a).map((r) => ({ "@type": "Question", name: r.q, acceptedAnswer: { "@type": "Answer", text: r.a } })) });
    case "breadcrumbs": return make("BreadcrumbList", { itemListElement: rows("items").filter((r) => r.name).map((r, i) => some({ "@type": "ListItem", position: i + 1, name: r.name, item: r.url })) });
    case "service": return make("Service", { name: v.name, description: v.description, provider: org(v.provider), areaServed: v.areaServed });
    case "localbusiness": {
      const address = some({ streetAddress: v.street, addressLocality: v.city, addressRegion: v.region, postalCode: v.postalCode, addressCountry: v.country });
      return make("LocalBusiness", { name: v.name, telephone: v.telephone, email: v.email, priceRange: v.priceRange, url: v.url, image: v.image, address: Object.keys(address).length ? { "@type": "PostalAddress", ...address } : undefined });
    }
    case "organization": return make("Organization", { name: v.name, url: v.url, logo: v.logo, description: v.description, sameAs: lines(v.sameAs) });
    case "article": return make("Article", { headline: v.headline, description: v.description, image: v.image, author: org(v.author), datePublished: v.datePublished, dateModified: v.dateModified });
    case "product": return make("Product", { name: v.name, description: v.description, image: v.image, sku: v.sku, brand: v.brand ? { "@type": "Brand", name: v.brand } : undefined, offers: v.price ? { "@type": "Offer", price: v.price, priceCurrency: v.currency || "USD" } : undefined });
    case "reviews": return v.itemName && v.ratingValue && v.reviewCount ? make("Product", { name: v.itemName, aggregateRating: some({ "@type": "AggregateRating", ratingValue: v.ratingValue, reviewCount: v.reviewCount, bestRating: v.bestRating }) }) : null;
    case "howto": return make("HowTo", { name: v.name, description: v.description, step: rows("steps").filter((r) => r.text || r.name).map((r) => some({ "@type": "HowToStep", name: r.name, text: r.text })) });
    case "event": return make("Event", { name: v.name, description: v.description, startDate: v.startDate, endDate: v.endDate, url: v.url, location: v.location ? { "@type": "Place", name: v.location, address: v.location } : undefined });
    case "video": return make("VideoObject", { name: v.name, description: v.description, thumbnailUrl: v.thumbnailUrl, uploadDate: v.uploadDate, contentUrl: v.contentUrl, embedUrl: v.embedUrl });
    case "webpage": return make("WebPage", { name: v.name, description: v.description, url: v.url });
    case "website": return make("WebSite", { name: v.name, url: v.url, potentialAction: v.searchUrl ? { "@type": "SearchAction", target: v.searchUrl, "query-input": "required name=search_term_string" } : undefined });
    default: return null;
  }
}

// ---- Score ----------------------------------------------------------------------------------

export type Scored = { path: string; title: string; description: string; focus: string; image: string; indexable: boolean; schema: number };
export type Check = { ok: boolean; label: string; level: "error" | "warn"; weight: number };
const has = (hay: string, needle: string) => !!needle && hay.toLowerCase().includes(needle.toLowerCase());

export function checks(p: Scored): Check[] {
  const t = p.title.length, d = p.description.length, slug = p.path.replace(/[-/]+/g, " ");
  const c = (ok: boolean, weight: number, level: Check["level"], good: string, bad: string): Check => ({ ok, weight, level, label: ok ? good : bad });
  return [
    c(t > 0, 15, "error", "Has a title", "Title is missing"),
    c(t >= LIMITS.title.min && t <= LIMITS.title.max, 10, "warn", "Title length is good", t < LIMITS.title.min ? "Title is short (aim for 30 to 60 characters)" : "Title is long and may be cut (aim for 30 to 60 characters)"),
    c(d > 0, 15, "error", "Has a description", "Description is missing"),
    c(d >= LIMITS.description.min && d <= LIMITS.description.max, 10, "warn", "Description length is good", d < LIMITS.description.min ? "Description is short (aim for 70 to 160 characters)" : "Description is long and may be cut (aim for 70 to 160 characters)"),
    c(!!p.focus, 8, "warn", "Focus keyword is set", "No focus keyword"),
    c(has(p.title, p.focus), 10, "warn", "Keyword is in the title", "Keyword is not in the title"),
    c(has(p.description, p.focus), 6, "warn", "Keyword is in the description", "Keyword is not in the description"),
    c(has(slug, p.focus) || p.path === "/", 4, "warn", "Keyword is in the address", "Keyword is not in the address"),
    c(!!p.image, 7, "warn", "Share picture is set", "No share picture"),
    c(p.schema > 0, 5, "warn", "Has structured data", "No structured data"),
    c(p.indexable, 10, "error", "Search engines may list it", "Hidden from search engines"),
  ];
}
export const score = (p: Scored) => { const all = checks(p); return Math.round((all.reduce((a, c) => a + (c.ok ? c.weight : 0), 0) / all.reduce((a, c) => a + c.weight, 0)) * 100); };
export const tone = (n: number) => (n >= 80 ? "good" : n >= 55 ? "fair" : "poor");
