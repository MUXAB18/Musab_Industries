"use server";
import { eq } from "drizzle-orm";
import { db, seoRedirects } from "@/db";
import { requireSeo } from "@/lib/seo/auth";
import { addRedirect, cleanRedirect, getPageSeo, logActivity, savePageSeo, saveSetting } from "@/lib/seo/store";
import { cleanRobots } from "@/lib/seo/site-types";
import { overview } from "@/lib/seo/overview";
import { block } from "@/lib/seo/types";
import { str } from "@/app/admin/actions/util";
import { run } from "./run";

const BACK = "/seopanel/redirects";

export async function createRedirect(form: FormData) {
  const user = await requireSeo();
  await run(BACK, async () => { await addRedirect({ source: str(form, "source"), target: str(form, "target"), code: Number(form.get("code")), note: str(form, "note") }, user.email); return "Redirect saved. It starts working within 5 minutes."; });
}
export async function redirectAction(form: FormData) {
  const user = await requireSeo();
  const id = Number(form.get("id")) || 0, intent = str(form, "intent");
  await run(BACK, async () => {
    const [r] = await db.select().from(seoRedirects).where(eq(seoRedirects.id, id));
    if (!r) throw new Error("That redirect no longer exists.");
    if (intent === "delete") { await db.delete(seoRedirects).where(eq(seoRedirects.id, id)); await logActivity(user.email, `Redirect deleted: ${r.source}`); return "Redirect deleted."; }
    if (intent === "pause") { await db.update(seoRedirects).set({ enabled: false }).where(eq(seoRedirects.id, id)); await logActivity(user.email, `Redirect paused: ${r.source}`); return "Redirect paused."; }
    if (intent !== "enable") throw new Error("Unknown action.");
    // Enabled through the same checks as a new one, so a loop cannot be switched on.
    await addRedirect({ source: r.source, target: r.target, code: r.code, note: r.note ?? "" }, user.email);
    return "Redirect enabled.";
  });
}
/** One per line: old new [301|302] note. Commas or tabs work too. Nothing is saved unless every line is good. */
export async function importRedirects(form: FormData) {
  const user = await requireSeo();
  await run(BACK, async () => {
    const lines = block(form.get("lines"), 60_000).split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && !/^(from|source|old)\b/i.test(l));
    if (!lines.length) throw new Error("Paste at least one line.");
    if (lines.length > 300) throw new Error("Import 300 lines at a time at most.");
    const rows = lines.map((l, i) => {
      const [source, target = "", ...rest] = l.split(/[,\t]\s*|\s+/);
      const code = rest[0] === "302" || rest[0] === "301" ? Number(rest.shift()) : 301;
      try { return cleanRedirect({ source, target, code, note: rest.join(" ") }); }
      catch (e) { throw new Error(`Nothing was imported. Line ${i + 1}: ${e instanceof Error ? e.message : e}`); }
    });
    let n = 0;
    for (const r of rows) {
      try { await addRedirect({ ...r, note: r.note ?? "" }, user.email); n++; }
      catch (e) { throw new Error(`${n} imported. Stopped at ${r.source}: ${e instanceof Error ? e.message : e}`); }
    }
    return `${n} redirect(s) imported.`;
  });
}

export async function saveSitemap(form: FormData) {
  const user = await requireSeo();
  await run("/seopanel/sitemap", async () => {
    const { rows } = await overview();
    const listed = new Set(form.getAll("page").map(String));
    let n = 0;
    for (const { page } of rows) {
      if (!listed.has(page.path)) continue;
      const seo = await getPageSeo(page.path);
      const sitemap = { exclude: form.get(`in:${page.path}`) !== "on", priority: str(form, `priority:${page.path}`), frequency: str(form, `frequency:${page.path}`) };
      if (await savePageSeo(page.path, { ...seo, sitemap }, user.email, "Sitemap setting")) n++;
    }
    return n ? `${n} page(s) saved.` : "Nothing changed.";
  });
}

export async function saveRobots(form: FormData) {
  const user = await requireSeo();
  await run("/seopanel/robots", async () => {
    const agents = form.getAll("agent").map(String), allow = form.getAll("botAllow").map(String), disallow = form.getAll("botDisallow").map(String);
    const wanted = agents.map((agent, i) => ({ agent: agent.trim(), allow: allow[i], disallow: disallow[i] })).filter((b) => b.agent);
    const value = cleanRobots({ allow: str(form, "allow"), disallow: str(form, "disallow"), bots: wanted });
    const typed = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean).length;
    const bad = typed(str(form, "allow")) !== value.allow.length || typed(str(form, "disallow")) !== value.disallow.length || wanted.length !== value.bots.length
      || wanted.some((b, i) => typed(b.allow) + typed(b.disallow) !== typed(value.bots[i]?.allow ?? "") + typed(value.bots[i]?.disallow ?? ""));
    if (bad) throw new Error("Nothing was saved. Each path starts with / or *, one per line, and a crawler name has only letters, numbers, dots and dashes.");
    await saveSetting("robots", value, user.email, "Robots.txt saved");
    return "Saved.";
  });
}
export async function saveLlms(form: FormData) {
  const user = await requireSeo();
  await run("/seopanel/llms", async () => {
    const text = str(form, "intent") === "auto" ? "" : block(form.get("text"), 40_000);
    await saveSetting("llms", { text }, user.email, text ? "llms.txt saved" : "llms.txt set to automatic");
    return text ? "Saved." : "The file is written automatically from your pages again.";
  });
}
