import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { db, seoKeywords, seoRankings, seoSearchData } from "@/db";
import { SLUGS, type Slug } from "@/config/businesses";
import { businessId } from "./leads";
import { errText, log } from "./log";

/** Search Console property per business, e.g. GSC_SITE_LEATHER=sc-domain:example.com */
export const gscSite = (slug: Slug) => process.env[`GSC_SITE_${slug.toUpperCase()}`] ?? "";
export const gscConfigured = () => !!process.env.GOOGLE_SERVICE_ACCOUNT_JSON && SLUGS.some(gscSite);

async function accessToken() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!;
  const key = JSON.parse(raw.trim().startsWith("{") ? raw : readFileSync(raw, "utf8")) as { client_email: string; private_key: string };
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: key.client_email, scope: "https://www.googleapis.com/auth/webmasters.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(key.private_key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }), signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Google token ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

type Row = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };
async function query(token: string, site: string, startDate: string, dimensions: string[]) {
  const res = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ startDate, endDate: new Date().toISOString().slice(0, 10), dimensions, rowLimit: 5000 }), signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Search Console ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (((await res.json()) as { rows?: Row[] }).rows ?? []);
}

/** Pulls the last 10 days (Google's data lags a few days) and upserts, so re-running is safe. */
export async function syncSearchConsole() {
  if (!gscConfigured()) return { ok: false, message: "Search Console is not configured." };
  const start = new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10);
  let saved = 0; const errors: string[] = [];
  try {
    const token = await accessToken();
    for (const slug of SLUGS.filter(gscSite)) {
      try {
        const bId = await businessId(slug);
        for (const dimension of ["query", "page"] as const) {
          const rows = await query(token, gscSite(slug), start, ["date", dimension]);
          for (let i = 0; i < rows.length; i += 500) {
            const batch = rows.slice(i, i + 500).map((r) => ({ businessId: bId, date: r.keys[0], dimension, value: r.keys[1].slice(0, 600), clicks: Math.round(r.clicks), impressions: Math.round(r.impressions), position: r.position.toFixed(2) }));
            await db.insert(seoSearchData).values(batch).onConflictDoUpdate({ target: [seoSearchData.businessId, seoSearchData.date, seoSearchData.dimension, seoSearchData.value], set: { clicks: sql`excluded.clicks`, impressions: sql`excluded.impressions`, position: sql`excluded.position` } });
            saved += batch.length;
          }
          if (dimension !== "query") continue;
          const tracked = await db.select().from(seoKeywords).where(eq(seoKeywords.businessId, bId));
          for (const k of tracked) for (const r of rows.filter((x) => x.keys[1].toLowerCase() === k.keyword.toLowerCase())) {
            const v = { position: r.position.toFixed(2), clicks: Math.round(r.clicks), impressions: Math.round(r.impressions), ctr: r.ctr.toFixed(4) };
            await db.insert(seoRankings).values({ keywordId: k.id, date: r.keys[0], ...v }).onConflictDoUpdate({ target: [seoRankings.keywordId, seoRankings.date], set: v });
          }
        }
      } catch (e) { errors.push(`${slug}: ${errText(e)}`); }
    }
  } catch (e) { errors.push(errText(e)); }
  if (errors.length) await log("error", "gsc", errors.join(" | "));
  return { ok: !errors.length, message: errors.length ? errors.join(" | ") : `Synced ${saved} rows.` };
}
