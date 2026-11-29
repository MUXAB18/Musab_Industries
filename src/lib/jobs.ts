import { and, eq } from "drizzle-orm";
import { db, jobRuns } from "@/db";
import { processDueJobs, markStale } from "./followups";
import { publishDuePosts, publishDueContent, collectMetrics, checkTokens } from "./social";
import { draftFromArticles, generateRepeats } from "./social-schedule";
import { beat } from "./social-settings";
import { syncSearchConsole, gscConfigured } from "./gsc";
import { sendWeeklyReport } from "./report";
import { errText, log } from "./log";

/** Runs a task once per period. A failed run is released so the next tick retries it. */
async function once(name: string, period: string, task: () => Promise<unknown>) {
  const claimed = await db.insert(jobRuns).values({ name, period }).onConflictDoNothing().returning();
  if (!claimed.length) return "already ran";
  try { return await task(); }
  catch (e) { await db.delete(jobRuns).where(and(eq(jobRuns.name, name), eq(jobRuns.period, period))); throw e; }
}

function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const start = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${Math.ceil(((+t - +start) / 86_400_000 + 1) / 7)}`;
}

/** One scheduler tick. Safe to call as often as you like, from anywhere. */
export async function runDueWork(now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const tasks: [string, () => Promise<unknown>][] = [
    ["followups", () => processDueJobs()],
    ["content", () => publishDueContent()],
    ["article-drafts", () => draftFromArticles()],
    ["repeats", () => generateRepeats()],
    ["social", () => publishDuePosts()],
    ["tokens", () => (now.getUTCHours() >= 3 ? once("tokens", day, checkTokens) : Promise.resolve("later"))],
    ["stale", () => once("stale", day, markStale)],
    ["metrics", () => once("metrics", now.toISOString().slice(0, 13), () => collectMetrics())],
    ["search-console", () => (gscConfigured() && now.getUTCHours() >= 3 ? once("gsc", day, async () => { const r = await syncSearchConsole(); if (!r.ok) throw new Error(r.message); return r.message; }) : Promise.resolve("skipped"))],
    // Mondays from 03:00 UTC (08:00 in Pakistan).
    ["weekly-report", () => (now.getUTCDay() === 1 && now.getUTCHours() >= 3 ? once("report", isoWeek(now), sendWeeklyReport) : Promise.resolve("not due"))],
  ];
  const out: Record<string, unknown> = {};
  // Lets the automation pages warn when nothing is running the schedule.
  await beat().catch((e) => log("warn", "scheduler", errText(e)));
  for (const [name, task] of tasks) {
    try { out[name] = await task(); }
    catch (e) { out[name] = `error: ${errText(e)}`; await log("error", name, errText(e)); }
  }
  return out;
}
