// Pictures from the media library. Public because the social platforms fetch them,
// but each address contains a long random key and cannot be guessed or listed.
import { eq } from "drizzle-orm";
import { db, socialMedia } from "@/db";
import { mediaKey, mediaPath } from "@/lib/social-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const key = mediaKey(mediaPath(file.replace(/\.jpg$/, "")));
  if (!key || !file.endsWith(".jpg")) return new Response("Not found", { status: 404 });
  const [m] = await db.select({ data: socialMedia.data }).from(socialMedia).where(eq(socialMedia.key, key));
  if (!m) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(m.data), { headers: { "Content-Type": "image/jpeg", "Content-Length": String(m.data.length), "Cache-Control": "public, max-age=86400" } });
}
