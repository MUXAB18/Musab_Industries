// The SEO panel's picture library: uploads, pictures at other addresses, and the files that ship with the website.
import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { desc, eq } from "drizzle-orm";
import { db, seoMedia, blogPosts } from "@/db";
import { mainUrl } from "@/config/businesses";
import { MAX_MEDIA, mediaUrl, sniff } from "./media-types";
import { allPages } from "./pages";
import { allPageSeo, getEdits, getGlobal, getLayouts, logActivity, saveSetting } from "./store";
import { fetchPage, pageImages, pool } from "./fetch";
import { line, webUrl } from "./types";

export type MediaItem = { id: number | null; url: string; name: string; kind: "uploaded" | "address" | "website"; size: number | null; used: string[] | null };

const columns = { id: seoMedia.id, key: seoMedia.key, name: seoMedia.name, mime: seoMedia.mime, size: seoMedia.size, url: seoMedia.url };
export const stored = async () => (await db.select(columns).from(seoMedia).orderBy(desc(seoMedia.id))).map((m) => ({ id: m.id, url: mediaUrl(m), name: m.name, kind: (m.url ? "address" : "uploaded") as MediaItem["kind"], size: m.size }));

export async function websiteFiles() {
  const root = path.join(process.cwd(), "public"), out: Omit<MediaItem, "used">[] = [];
  async function walk(dir: string) {
    for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else if (/\.(jpe?g|png|webp|gif|avif|svg)$/i.test(e.name) && out.length < 600) out.push({ id: null, url: `/${path.relative(root, full).split(path.sep).join("/")}`, name: e.name, kind: "website", size: (await fs.stat(full)).size });
    }
  }
  await walk(root);
  return out.sort((a, b) => a.url.localeCompare(b.url));
}

export async function upload(name: string, data: Buffer, actor: string) {
  if (data.length > MAX_MEDIA) throw new Error(`${name} is over 10 MB.`);
  const mime = sniff(data);
  if (!mime) throw new Error(`${name} is not a JPG, PNG, WebP, GIF or AVIF picture.`);
  const [m] = await db.insert(seoMedia).values({ key: randomBytes(18).toString("base64url"), name: line(name, 200) || "picture", mime, size: data.length, data }).returning(columns);
  await logActivity(actor, `Picture uploaded: ${m.name}`);
  return { url: mediaUrl(m), name: m.name };
}
export async function addAddress(address: string, name: string, actor: string) {
  const url = webUrl(address);
  if (!/^https?:\/\//i.test(url)) throw new Error("Enter a picture address that starts with https://.");
  const [have] = await db.select({ id: seoMedia.id }).from(seoMedia).where(eq(seoMedia.url, url));
  if (have) throw new Error("That address is already in the library.");
  await db.insert(seoMedia).values({ key: randomBytes(18).toString("base64url"), name: line(name, 200) || url.split("/").pop()?.slice(0, 200) || "picture", url });
  await logActivity(actor, `Picture address added: ${url}`);
}

/** One address in one spelling, so a picture is recognised wherever it is written. */
export function canonicalImage(src: string) {
  let s = src.startsWith(`${mainUrl()}/`) ? src.slice(mainUrl().length) : src;
  if (s.startsWith("/")) s = s.split("?")[0];
  return s;
}
/** Where pictures are named in saved settings, whether or not a scan has been run. */
async function savedUses() {
  const [pages, edits, g, layouts, posts] = await Promise.all([allPageSeo(), getEdits(), getGlobal(), getLayouts(), db.select({ title: blogPosts.title, body: blogPosts.body, data: blogPosts.data }).from(blogPosts)]);
  return [
    ...[...pages].map(([p, d]) => [p, JSON.stringify(d)] as const), ...edits.map((e) => [e.path, e.to] as const),
    ["Global settings", JSON.stringify(g)] as const, ["Site layout", JSON.stringify(layouts)] as const, ...posts.map((p) => [`Blog: ${p.title}`, `${p.body} ${JSON.stringify(p.data)}`] as const),
  ];
}

/** Opens every page and notes which pictures it shows. */
export async function scan(actor: string) {
  const pages = await allPages();
  const used: Record<string, string[]> = {};
  const add = (src: string, where: string) => { const list = (used[canonicalImage(src)] ??= []); if (!list.includes(where)) list.push(where); };
  let failed = 0;
  await pool(pages, 4, async (p) => {
    try {
      const got = await fetchPage(p.path);
      if (got.status !== 200) { failed++; return; }
      for (const i of pageImages(got.html)) add(i.src, p.path);
      // Pictures named in styles or in data on the page.
      for (const m of got.html.matchAll(/(?:url\(\s*["']?|content=")((?:https?:\/\/[^"')\s]+|\/[^"')\s]+)\.(?:jpe?g|png|webp|gif|avif|svg))/gi)) add(m[1], p.path);
    } catch { failed++; }
  });
  if (failed === pages.length) throw new Error("No page could be opened. Check NEXT_PUBLIC_SITE_URL (or SEO_FETCH_BASE).");
  await saveSetting("scan", { at: new Date().toISOString(), used }, actor, `Website scanned: ${pages.length} pages`);
  return `${pages.length - failed} page(s) scanned.${failed ? ` ${failed} could not be opened.` : ""}`;
}

export async function library(scanned: Record<string, string[]> | undefined): Promise<MediaItem[]> {
  const [own, files, saved] = await Promise.all([stored(), websiteFiles(), savedUses()]);
  return [...own, ...files].map((m) => {
    const inSettings = saved.filter(([, text]) => text.includes(m.url)).map(([w]) => w);
    const onPages = scanned?.[canonicalImage(m.url)] ?? [];
    return { ...m, used: scanned || inSettings.length ? [...new Set([...onPages, ...inSettings])] : null };
  });
}
export async function remove(id: number, actor: string) {
  const [m] = await db.select(columns).from(seoMedia).where(eq(seoMedia.id, id));
  if (!m) throw new Error("That picture is already gone.");
  const url = mediaUrl(m), where = (await savedUses()).filter(([, text]) => text.includes(url)).map(([w]) => w);
  if (where.length) throw new Error(`This picture is used here: ${where.slice(0, 4).join(", ")}. Replace it there first.`);
  await db.delete(seoMedia).where(eq(seoMedia.id, id));
  await logActivity(actor, `Picture deleted: ${m.name}`);
}
