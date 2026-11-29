// Pictures uploaded in the SEO panel. Public because the website shows them; each address holds a long random key.
import { eq } from "drizzle-orm";
import { db, seoMedia } from "@/db";
import { mediaUrl } from "@/lib/seo/media-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params, key = /^([A-Za-z0-9_-]{16,64})\.[a-z]{3,4}$/.exec(file)?.[1];
  if (!key) return new Response("Not found", { status: 404 });
  const [m] = await db.select().from(seoMedia).where(eq(seoMedia.key, key));
  if (!m?.data || mediaUrl(m) !== `/api/seo-media/${file}`) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(m.data), { headers: { "Content-Type": m.mime!, "Content-Length": String(m.data.length), "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" } });
}
