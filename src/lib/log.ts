import { db, appLogs, rateLimits } from "@/db";
import { sql } from "drizzle-orm";

type Level = "info" | "warn" | "error";
/** Writes to the console and the app_logs table. Never throws. */
export async function log(level: Level, source: string, message: string) {
  console[level === "info" ? "log" : level](`[${source}] ${message}`);
  try { await db.insert(appLogs).values({ level, source, message: message.slice(0, 2000) }); } catch { /* database down: console is enough */ }
}
export const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Fixed-window limiter stored in Postgres. Returns false when over the limit. */
export async function allow(key: string, limit: number, windowMinutes: number) {
  const fresh = sql`${rateLimits.windowStart} < now() - make_interval(mins => ${windowMinutes})`;
  const [row] = await db.insert(rateLimits).values({ key, windowStart: new Date(), count: 1 })
    .onConflictDoUpdate({ target: rateLimits.key, set: {
      count: sql`case when ${fresh} then 1 else ${rateLimits.count} + 1 end`,
      windowStart: sql`case when ${fresh} then now() else ${rateLimits.windowStart} end`,
    } }).returning();
  return row.count <= limit;
}
export const clientIp = (h: Headers) => h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
