// Site-wide settings of the SEO panel, with the cleaning each one goes through. Safe to import in the browser.
import { block, line, list, metaTag, rec, safeUrl, webUrl, type Tag } from "./types";

export type Global = {
  siteName: string; titleTemplate: string; xHandle: string; shareImage: string; title: string; description: string; keywords: string;
  business: { name: string; priceRange: string; phone: string; email: string; description: string; logo: string; street: string; city: string; region: string; postalCode: string; country: string; profiles: string };
  social: Record<(typeof NETWORKS)[number], string>;
  hideSite: boolean; meta: Tag[]; richPins: boolean;
};
export const NETWORKS = ["instagram", "facebook", "linkedin", "x", "youtube", "pinterest", "tiktok"] as const;
export const BUSINESS_FIELDS = [["name", "Business name"], ["priceRange", "Price range, e.g. $$"], ["phone", "Phone"], ["email", "Email"], ["logo", "Logo address"], ["street", "Street"], ["city", "City"], ["region", "Region"], ["postalCode", "Postal code"], ["country", "Country code, e.g. PK"]] as const;

export function cleanGlobal(v: unknown): Global {
  const g = rec(v), b = rec(g.business), s = rec(g.social), template = line(g.titleTemplate, 100), handle = line(g.xHandle, 40).replace(/^@?/, "");
  return {
    siteName: line(g.siteName, 100), titleTemplate: template.includes("%s") ? template : "", xHandle: /^\w{1,30}$/.test(handle) ? `@${handle}` : "",
    shareImage: webUrl(g.shareImage), title: line(g.title, 200), description: line(g.description, 400), keywords: line(g.keywords, 400),
    business: {
      name: line(b.name), priceRange: line(b.priceRange, 20), phone: line(b.phone, 60), email: line(b.email, 160), description: block(b.description, 1000), logo: webUrl(b.logo),
      street: line(b.street), city: line(b.city, 100), region: line(b.region, 100), postalCode: line(b.postalCode, 20), country: line(b.country, 60),
      profiles: block(b.profiles, 2000).split("\n").map(webUrl).filter(Boolean).join("\n"),
    },
    social: Object.fromEntries(NETWORKS.map((n) => [n, webUrl(s[n])])) as Global["social"],
    hideSite: !!g.hideSite, meta: list(g.meta, metaTag, 30), richPins: !!g.richPins,
  };
}

/** Each identifier is checked against its own pattern, because it is placed inside a script. */
export const TRACKERS = [
  { key: "ga4", label: "Google Analytics 4", hint: "G-XXXXXXXXXX", pattern: /^G-[A-Z0-9]{4,20}$/ },
  { key: "gtm", label: "Google Tag Manager", hint: "GTM-XXXXXXX", pattern: /^GTM-[A-Z0-9]{4,12}$/ },
  { key: "ads", label: "Google Ads", hint: "AW-123456789", pattern: /^AW-\d{6,15}$/ },
  { key: "adsLabel", label: "Google Ads conversion label (quote sent)", hint: "AbC-dEfG123", pattern: /^[A-Za-z0-9_-]{4,40}$/ },
  { key: "meta", label: "Meta pixel", hint: "Numbers only", pattern: /^\d{6,20}$/ },
  { key: "tiktok", label: "TikTok pixel", hint: "Letters and numbers", pattern: /^[A-Z0-9]{10,30}$/ },
  { key: "linkedin", label: "LinkedIn insight partner ID", hint: "Numbers only", pattern: /^\d{4,12}$/ },
  { key: "clarity", label: "Microsoft Clarity", hint: "Project ID", pattern: /^[a-z0-9]{6,20}$/ },
  { key: "hotjar", label: "Hotjar site ID", hint: "Numbers only", pattern: /^\d{4,12}$/ },
] as const;
export const VERIFICATIONS = [
  { key: "google", label: "Google Search Console", meta: "google-site-verification" },
  { key: "bing", label: "Bing Webmaster", meta: "msvalidate.01" },
  { key: "pinterest", label: "Pinterest", meta: "p:domain_verify" },
  { key: "facebookDomain", label: "Facebook domain", meta: "facebook-domain-verification" },
  { key: "facebookApp", label: "Facebook App ID", meta: "fb:app_id" },
] as const;
export type Tags = Record<(typeof TRACKERS)[number]["key"] | (typeof VERIFICATIONS)[number]["key"] | "head" | "body", string>;
export function cleanTags(v: unknown): Tags {
  const t = rec(v);
  return Object.fromEntries([
    ...TRACKERS.map((x) => { const s = line(t[x.key], 60); return [x.key, x.pattern.test(s) ? s : ""]; }),
    ...VERIFICATIONS.map((x) => { const s = line(t[x.key], 200); return [x.key, /^[A-Za-z0-9_.=-]*$/.test(s) ? s : ""]; }),
    ["head", block(t.head, 20_000)], ["body", block(t.body, 20_000)],
  ]) as Tags;
}

export type Robots = { allow: string[]; disallow: string[]; bots: { agent: string; allow: string; disallow: string }[] };
const robotPath = (v: string) => { const s = v.trim().slice(0, 300); return /^[/*][^\s#]*$/.test(s) ? s : null; };
export const paths = (v: unknown) => (Array.isArray(v) ? v.map(String) : String(v ?? "").split("\n")).map(robotPath).filter((x): x is string => !!x).slice(0, 100);
export function cleanRobots(v: unknown): Robots {
  const r = rec(v);
  return { allow: paths(r.allow), disallow: paths(r.disallow), bots: list(r.bots, (x) => { const b = rec(x), agent = line(b.agent, 100); return /^[\w*.\- /]+$/.test(agent) ? { agent, allow: paths(b.allow).join("\n"), disallow: paths(b.disallow).join("\n") } : null; }, 30) };
}

/** A change applied in the visitor's browser after the page loads. */
export type Edit = {
  id: string; tool: "content" | "text" | "links" | "images"; kind: "text" | "replace" | "link" | "alt" | "src" | "placeholder";
  path: string; find: string; nth: number | null; to: string; newTab: boolean; nofollow: boolean;
};
export function cleanEdit(v: unknown): Edit | null {
  const e = rec(v);
  const tool = (["content", "text", "links", "images"] as const).find((x) => x === e.tool), kind = (["text", "replace", "link", "alt", "src", "placeholder"] as const).find((x) => x === e.kind);
  const path = e.path === "*" ? "*" : /^\/[^\s]{0,299}$/.test(line(e.path)) ? line(e.path) : "";
  const find = typeof e.find === "string" ? e.find.slice(0, 2000) : "";
  const to = kind === "link" ? safeUrl(e.to) : kind === "src" ? webUrl(e.to) : block(e.to, 4000);
  if (!tool || !kind || !path || !find.trim() || ((kind === "link" || kind === "src") && !to)) return null;
  const nth = Number.isInteger(e.nth) && (e.nth as number) >= 0 ? (e.nth as number) : null;
  return { id: line(e.id, 40) || Math.random().toString(36).slice(2, 10), tool, kind, path, find, nth, to, newTab: !!e.newTab, nofollow: !!e.nofollow };
}

/** Structured page content, written into the page on the server. */
export type PageContent = { faqs?: { q: string; a: string }[]; steps?: { title: string; text: string }[]; blurbs?: Record<string, string> };
export function cleanContent(v: unknown): PageContent {
  const c = rec(v), out: PageContent = {};
  const faqs = list(c.faqs, (x) => { const f = rec(x), q = line(f.q, 300), a = block(f.a, 2000); return q && a ? { q, a } : null; }, 40);
  const steps = list(c.steps, (x) => { const s = rec(x), title = line(s.title, 120), text = block(s.text, 800); return title && text ? { title, text } : null; }, 5);
  const blurbs = Object.fromEntries(Object.entries(rec(c.blurbs)).map(([k, x]) => [k.slice(0, 40), line(x, 300)]).filter(([, x]) => x));
  if (faqs.length) out.faqs = faqs;
  if (steps.length) out.steps = steps;
  if (Object.keys(blurbs).length) out.blurbs = blurbs;
  return out;
}
