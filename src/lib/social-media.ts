// Picture library, and turning the addresses stored on a post into something a publisher can send.
import { randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, socialMedia, contentItems, products } from "@/db";
import { mainUrl } from "@/config/businesses";
import type { MediaFacts } from "./social-platforms";

/** Hosts such as Vercel refuse request bodies above 4.5 MB. The browser shrinks pictures before sending. */
export const MAX_UPLOAD = 4_000_000;
const MAX_REMOTE = 10_000_000;

/** Width and height from a JPEG header. Null when the bytes are not a JPEG. */
export function jpegSize(b: Buffer): { width: number; height: number } | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; }
    // Start-of-frame markers carry the size; C4, C8 and CC are not frames.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      const height = b.readUInt16BE(i + 5), width = b.readUInt16BE(i + 7);
      return width && height ? { width, height } : null;
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

export const mediaPath = (key: string) => `/api/media/${key}.jpg`;
export const mediaKey = (url: string) => /^\/api\/media\/([A-Za-z0-9_-]{16,64})\.jpg$/.exec(url)?.[1] ?? null;

export async function saveMedia(businessId: number, name: string, data: Buffer, alt: string | null) {
  if (data.length > MAX_UPLOAD) throw new Error("That picture is over 4 MB.");
  const size = jpegSize(data);
  if (!size) throw new Error("That file is not a JPEG picture.");
  const [row] = await db.insert(socialMedia).values({
    businessId, key: randomBytes(18).toString("base64url"), name: name.slice(0, 200) || "picture.jpg", alt: alt?.slice(0, 300) || null,
    size: data.length, ...size, data,
  }).returning({ id: socialMedia.id, key: socialMedia.key, name: socialMedia.name, width: socialMedia.width, height: socialMedia.height });
  return { ...row, url: mediaPath(row.key) };
}

export const listMedia = (businessId?: number, limit = 200) =>
  db.select({ id: socialMedia.id, businessId: socialMedia.businessId, key: socialMedia.key, name: socialMedia.name, alt: socialMedia.alt, size: socialMedia.size, width: socialMedia.width, height: socialMedia.height, createdAt: socialMedia.createdAt })
    .from(socialMedia).where(businessId ? eq(socialMedia.businessId, businessId) : undefined).orderBy(sql`${socialMedia.id} desc`).limit(limit);

export async function mediaUses(url: string) {
  const rows = await db.select({ id: contentItems.id }).from(contentItems)
    .where(sql`${contentItems.media} @> ${JSON.stringify([url])}::jsonb or ${contentItems.mediaUrl} = ${url}`);
  return rows.length;
}
export async function removeMedia(id: number) {
  const [m] = await db.select({ key: socialMedia.key }).from(socialMedia).where(eq(socialMedia.id, id));
  if (!m) return;
  if (await mediaUses(mediaPath(m.key))) throw new Error("A post uses this picture. Remove it from the post first.");
  if ((await db.select({ id: products.id }).from(products).where(eq(products.image, mediaPath(m.key))).limit(1)).length)
    throw new Error("A website product uses this picture. Change the product's photo first.");
  await db.delete(socialMedia).where(eq(socialMedia.id, id));
}

/** True when a platform on the internet could open the address. */
export function isPublicUrl(address: string) {
  try {
    const u = new URL(address), h = u.hostname.toLowerCase();
    return u.protocol === "https:" && h.includes(".") && !isIP(h.replace(/^\[|\]$/g, "")) && !/(^|\.)(localhost|local|internal|test|invalid)$/.test(h);
  } catch { return false; }
}

/** An address typed by a person: our own library or a public https picture, nothing else. */
export const validMediaUrl = (u: string) => !!mediaKey(u) || isPublicUrl(u);

export async function mediaFacts(list: string[]): Promise<MediaFacts[]> {
  const keys = list.map(mediaKey).filter((k): k is string => !!k);
  const rows = keys.length ? await db.select({ key: socialMedia.key, width: socialMedia.width, height: socialMedia.height }).from(socialMedia).where(inArray(socialMedia.key, keys)) : [];
  return list.map((url) => { const r = rows.find((x) => x.key === mediaKey(url)); return { url, width: r?.width, height: r?.height }; });
}

/** A library picture that has since been deleted is reported before anything is sent. */
export async function missingMedia(list: string[]) {
  const facts = await mediaFacts(list);
  return facts.filter((f) => mediaKey(f.url) && !f.width).map((f) => f.url);
}

export type PublishMedia = {
  url: string; // absolute
  public: boolean; // the platform can fetch it itself
  load: () => Promise<{ data: Buffer; mime: string }>;
};

export function toPublishMedia(list: string[]): PublishMedia[] {
  return list.map((stored) => {
    const key = mediaKey(stored);
    const url = key ? `${mainUrl().replace(/\/$/, "")}${stored}` : stored;
    return {
      url, public: isPublicUrl(url),
      load: async () => {
        if (key) {
          const [m] = await db.select({ data: socialMedia.data }).from(socialMedia).where(and(eq(socialMedia.key, key)));
          if (!m) throw new Error("A picture on this post was deleted.");
          return { data: m.data, mime: "image/jpeg" };
        }
        if (!isPublicUrl(url)) throw new Error("The picture address must be a public https address.");
        // Redirects are refused so a public address cannot lead the server somewhere private.
        const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20000) });
        const mime = res.headers.get("content-type")?.split(";")[0] ?? "";
        if (!res.ok || !mime.startsWith("image/")) throw new Error(`The picture address did not return a picture (${res.status}).`);
        const data = Buffer.from(await res.arrayBuffer());
        if (data.length > MAX_REMOTE) throw new Error("The picture at that address is over 10 MB.");
        return { data, mime };
      },
    };
  });
}
