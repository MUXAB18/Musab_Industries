// Where the SEO panel keeps its changes. Reads never fail: without a database the website shows its built-in values.
import { cache } from "react";
import { desc, eq, inArray, lt, sql } from "drizzle-orm";
import { db, settings, seoPages, seoHistory, seoActivity, seoRedirects } from "@/db";
import { writeSetting } from "@/lib/settings";
import { isSlug } from "@/config/businesses";
import { cleanPage, emptyPage, isEmptyPage, rec, safeUrl, line, type PageSeo } from "./types";
import { cleanContent, cleanEdit, cleanGlobal, cleanRobots, cleanTags, type Edit, type PageContent } from "./site-types";
import { cleanFooter, cleanHeader, defaultFooter, defaultHeader, type SiteLayouts } from "./layout";
import { sanitize } from "./html";

async function setting(key: string): Promise<unknown> {
  try { return (await db.select().from(settings).where(eq(settings.key, key)))[0]?.value ?? null; } catch { return null; }
}
export const getGlobal = cache(async () => cleanGlobal(await setting("seo:global")));
export const getTags = cache(async () => cleanTags(await setting("seo:tags")));
export const getRobots = cache(async () => cleanRobots(await setting("seo:robots")));
export const getLlms = async () => String(rec(await setting("seo:llms")).text ?? "");
export const getEdits = cache(async (): Promise<Edit[]> => { const v = rec(await setting("seo:edits")).list; return Array.isArray(v) ? v.map(cleanEdit).filter((e): e is Edit => !!e) : []; });
export const getContent = cache(async (): Promise<Record<string, PageContent>> => Object.fromEntries(Object.entries(rec(await setting("seo:content"))).map(([k, v]) => [k, cleanContent(v)])));
export const getLayouts = cache(async (): Promise<SiteLayouts> => {
  const out: SiteLayouts = {};
  for (const [slug, v] of Object.entries(rec(await setting("seo:layout")))) {
    if (!isSlug(slug)) continue;
    const x = rec(v);
    out[slug] = { ...(x.header ? { header: cleanHeader(x.header, defaultHeader(slug)) } : {}), ...(x.footer ? { footer: cleanFooter(x.footer, defaultFooter(slug)) } : {}) };
  }
  return out;
});

export async function logActivity(actor: string, action: string, historyId?: number) {
  await db.insert(seoActivity).values({ actor, action: action.slice(0, 300), historyId: historyId ?? null });
  // The panel shows the last 150; a few more are kept, older ones go.
  await db.delete(seoActivity).where(lt(seoActivity.id, sql`(select coalesce(max(id), 0) - 600 from seo_activity)`));
}
export async function saveSetting(key: "global" | "tags" | "robots" | "llms" | "edits" | "content" | "layout" | "scan", value: object, actor: string, action: string) {
  await writeSetting(`seo:${key}`, value);
  await logActivity(actor, action);
}
export const readScan = async () => rec(await setting("seo:scan")) as { at?: string; used?: Record<string, string[]> };

export const getPageSeo = cache(async (path: string): Promise<PageSeo> => {
  try {
    const [row] = await db.select().from(seoPages).where(eq(seoPages.path, path));
    return row ? cleanPage(row.data, sanitize) : emptyPage();
  } catch { return emptyPage(); }
});
export async function allPageSeo(): Promise<Map<string, PageSeo>> {
  try { return new Map((await db.select().from(seoPages)).map((r) => [r.path, cleanPage(r.data, sanitize)])); }
  catch { return new Map(); }
}

/** Saves one page, remembering what it was so the change can be undone. Returns false when nothing changed. */
export async function savePageSeo(path: string, input: unknown, actor: string, label: string) {
  if (!/^\/[^\s]{0,299}$/.test(path)) throw new Error("That is not a page address.");
  const next = cleanPage(input, sanitize);
  return db.transaction(async (tx) => {
    // One writer per page, so the history holds every version.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`seo:${path}`}))`);
    const [old] = await tx.select().from(seoPages).where(eq(seoPages.path, path));
    const before = old ? cleanPage(old.data, sanitize) : emptyPage();
    if (JSON.stringify(before) === JSON.stringify(next)) return false;
    const [h] = await tx.insert(seoHistory).values({ path, before: old ? before : null, actor }).returning({ id: seoHistory.id });
    if (isEmptyPage(next)) await tx.delete(seoPages).where(eq(seoPages.path, path));
    else await tx.insert(seoPages).values({ path, data: next }).onConflictDoUpdate({ target: seoPages.path, set: { data: next, updatedAt: new Date() } });
    await tx.insert(seoActivity).values({ actor, action: `${label}: ${path}`, historyId: h.id });
    return true;
  });
}
export async function restorePage(historyId: number, actor: string) {
  const [h] = await db.select().from(seoHistory).where(eq(seoHistory.id, historyId));
  if (!h) throw new Error("That earlier version is no longer kept.");
  await savePageSeo(h.path, h.before ?? emptyPage(), actor, "Restored an earlier version");
  return h.path;
}
export const recentActivity = (limit = 150) => db.select().from(seoActivity).orderBy(desc(seoActivity.id)).limit(limit);
export const historyPaths = async (ids: number[]) => (ids.length ? db.select({ id: seoHistory.id, path: seoHistory.path }).from(seoHistory).where(inArray(seoHistory.id, ids)) : []);

// ---- Redirects --------------------------------------------------------------------------------

/** "/old-page/" and "/old-page" are the same address. */
export const normalizePath = (v: string) => {
  let s = v.trim();
  try { if (/^https?:\/\//i.test(s)) s = new URL(s).pathname; } catch { return ""; }
  s = s.split(/[?#]/)[0];
  if (s.length > 1) s = s.replace(/\/+$/, "");
  return /^\/(?!\/)[^\s\\<>"]{0,499}$/.test(s) ? s : "";
};
export const PROTECTED = /^\/(admin|automation|seopanel|api|_next)(\/|$)/;
export type RedirectInput = { source: string; target: string; code: number; note?: string };
export function cleanRedirect(r: RedirectInput) {
  const source = normalizePath(r.source), target = safeUrl(r.target, 600);
  if (!source) throw new Error("The old address must be a path on this website, for example /old-page.");
  if (PROTECTED.test(source)) throw new Error("The admin panels and the site's own services cannot be redirected.");
  if (!target || !/^(\/|https?:\/\/)/i.test(target)) throw new Error("The new address must start with / or https://.");
  if (normalizePath(target) === source && target.startsWith("/")) throw new Error("An address cannot redirect to itself.");
  return { source, target, code: r.code === 302 ? 302 : 301, note: line(r.note, 300) || null };
}
export async function addRedirect(r: RedirectInput, actor: string) {
  const v = cleanRedirect(r);
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('seo-redirects'))`);
    const rows = await tx.select().from(seoRedirects).where(eq(seoRedirects.enabled, true));
    // Following the new rule must never lead back to where it started.
    let at = normalizePath(v.target);
    for (let i = 0; i < 20 && v.target.startsWith("/"); i++) {
      const hop = rows.find((x) => x.source === at && x.source !== v.source);
      if (!hop || !hop.target.startsWith("/")) break;
      at = normalizePath(hop.target);
      if (at === v.source) throw new Error("This would make a loop: the new address already leads back to the old one.");
    }
    await tx.insert(seoRedirects).values(v).onConflictDoUpdate({ target: seoRedirects.source, set: { ...v, enabled: true } });
  });
  await logActivity(actor, `Redirect ${v.source} → ${v.target} (${v.code})`);
}
export const listRedirects = () => db.select().from(seoRedirects).orderBy(desc(seoRedirects.id));
