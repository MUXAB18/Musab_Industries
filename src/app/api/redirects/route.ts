// The active redirects, read by the middleware. They are public by nature: anyone can follow them.
import { eq } from "drizzle-orm";
import { db, seoRedirects } from "@/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(seoRedirects).where(eq(seoRedirects.enabled, true));
    return Response.json(Object.fromEntries(rows.map((r) => [r.source, [r.target, r.code]])), { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
}
