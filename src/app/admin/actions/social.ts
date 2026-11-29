"use server";
// Server actions behind /automation. Each one checks the sign-in itself: an action can be called without its page.
import { and, desc, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, socialAccounts, socialPosts, socialSlots, postMetrics } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { encrypt } from "@/lib/crypto";
import { checkAccount, collectMetrics, publishDuePosts } from "@/lib/social";
import * as S from "@/lib/social-schedule";
import { getSocialSettings, saveSocialSettings } from "@/lib/social-settings";
import { removeMedia } from "@/lib/social-media";
import { fromPk, parseInput } from "@/lib/social-time";
import { isPlatform, platformLabel, PLATFORMS } from "@/lib/social-platforms";
import { draftSocialPost } from "@/lib/ai";
import { stats } from "@/lib/stats";
import { SLUGS, isSlug } from "@/config/businesses";
import { errText, log } from "@/lib/log";
import { done, num, pkTime, str } from "./util";

const BASE = "/automation";
const refresh = () => revalidatePath("/", "layout");
/** Only ever send someone back to an automation page. */
const back = (form: FormData, fallback = BASE) => { const v = str(form, "back"); return /^\/automation(\/[a-z0-9/-]*)?(\?[A-Za-z0-9=&_-]*)?$/.test(v) ? v : fallback; };
const ids = (form: FormData, name: string) => form.getAll(name).map(Number).filter((n) => Number.isInteger(n) && n > 0);

async function readable(e: unknown) {
  const message = errText(e);
  if (!message.startsWith("Failed query")) return message;
  await log("error", "automation", message);
  return "The database refused that. Try again.";
}
/** Runs the work, then returns to the page with what happened. */
async function run(path: string, work: () => Promise<string>): Promise<never> {
  let message: string, bad = false;
  try { message = await work(); } catch (e) { message = await readable(e); bad = true; }
  refresh();
  done(path, message, bad);
}
const signedIn = () => requireUser(undefined, BASE);
const owner = () => requireUser("owner", BASE);

// ---- Writing and approving ------------------------------------------------------------------

function draftFrom(form: FormData): S.DraftInput {
  const mode = str(form, "mode");
  let media: unknown = [];
  try { media = JSON.parse(str(form, "media") || "[]"); } catch { /* treated as none */ }
  return {
    id: Number(form.get("id")) || null, business: str(form, "business"), title: str(form, "title"), body: String(form.get("body") ?? ""),
    variants: Object.fromEntries(PLATFORMS.map((p) => [p, String(form.get(`variant:${p}`) ?? "")])),
    media: Array.isArray(media) ? media.filter((m): m is string => typeof m === "string") : [],
    addLink: form.get("addLink") === "on", accounts: ids(form, "account"),
    mode: mode === "now" || mode === "at" || mode === "queue" ? mode : "none", at: parseInput(str(form, "at")), aiGenerated: str(form, "ai") === "1",
  };
}

/** The composer keeps what was typed when something is wrong, so errors are returned, not redirected. */
export async function submitPost(_: unknown, form: FormData): Promise<{ error: string; id?: number }> {
  const user = await signedIn();
  const intent = str(form, "intent");
  let id: number;
  try { id = await S.savePost(draftFrom(form), user, intent === "review" || intent === "approve" ? "review" : "draft"); }
  catch (e) { return { error: await readable(e) }; }
  let message = intent === "review" ? "Sent for approval." : "Saved.", bad = false;
  if (intent === "approve") {
    try {
      const { item } = await S.loadPost(id);
      // Unchanged approved posts keep their approval; there is nothing more to approve.
      message = item.approvedAt ? "Saved. The post is already approved; schedule it below." : await S.approvePost(id, user);
    } catch (e) { message = `Saved, but not approved: ${await readable(e)}`; bad = true; }
  }
  refresh();
  done(`${BASE}/posts/${id}`, message, bad);
}

export async function postDecision(form: FormData) {
  const user = await signedIn();
  const id = Number(form.get("id")), intent = str(form, "intent"), here = `${BASE}/posts/${id}`;
  if (intent === "duplicate") {
    let copy = 0;
    try { copy = await S.duplicatePost(id, user); } catch (e) { done(here, await readable(e), true); }
    refresh(); done(`${BASE}/posts/${copy}`, "Copied. Edit it, then approve.");
  }
  if (intent === "delete") {
    try { await S.deletePost(id, user); } catch (e) { done(here, await readable(e), true); }
    refresh(); done(`${BASE}/posts`, "Deleted.");
  }
  await run(back(form, here), async () => {
    if (intent === "approve") return S.approvePost(id, user, str(form, "seen"));
    if (intent === "changes" || intent === "reject") return S.declinePost(id, user, str(form, "note"), intent);
    throw new Error("Unknown action.");
  });
}

export async function bulkApprove(form: FormData) {
  const user = await signedIn();
  await run(`${BASE}/posts?status=review`, async () => {
    const list = ids(form, "post");
    if (!list.length) throw new Error("Tick the posts to approve.");
    await S.requireApprover(user);
    let ok = 0;
    const problems: string[] = [];
    for (const id of list.slice(0, 100)) {
      try { const m = await S.approvePost(id, user, str(form, `seen:${id}`)); ok++; if (m.includes("not scheduled") || m.includes("time has passed")) problems.push(`Post ${id}: ${m}`); }
      catch (e) { problems.push(`Post ${id}: ${await readable(e)}`); }
    }
    if (problems.length) throw new Error(`${ok} approved. ${problems.join(" ")}`);
    return `${ok} post(s) approved.`;
  });
}

export async function scheduleApproved(form: FormData) {
  const user = await signedIn();
  const id = Number(form.get("id")), intent = str(form, "intent"), accounts = ids(form, "account");
  await run(`${BASE}/posts/${id}`, async () => {
    if (intent === "queue") return S.queuePost(id, accounts, user);
    if (intent === "now") return S.schedulePost(id, accounts, "now", user);
    const at = parseInput(str(form, "at"));
    if (!at) throw new Error("Choose the date and time, or use one of the other buttons.");
    return S.schedulePost(id, accounts, at, user);
  });
}

export async function importCsv(form: FormData) {
  const user = await signedIn();
  await run(`${BASE}/import`, async () => {
    const file = form.get("file");
    if (file instanceof File && file.size > 500_000) throw new Error("That file is too large. Import 100 posts at a time.");
    const text = file instanceof File && file.size ? await file.text() : String(form.get("csv") ?? "");
    if (!text.trim()) throw new Error("Choose a CSV file or paste its text.");
    return `${await S.importPosts(text, user)} post(s) imported. They are waiting for approval under Posts.`;
  });
}

/** AI wording for the composer. Returns text; saves nothing. */
export async function aiWrite(business: string, platform: string, topic: string): Promise<{ title?: string; body?: string; error?: string }> {
  await signedIn();
  if (!isSlug(business) || !isPlatform(platform)) return { error: "Choose a business and an account first." };
  if (topic.trim().length < 3) return { error: "Describe the topic in a few words." };
  try { return await draftSocialPost(business, platform, topic.slice(0, 500), (await stats()).topPosts.map((p) => `${p.platform}: ${p.title}`)); }
  catch (e) { return { error: await readable(e) }; }
}

// ---- The queue ------------------------------------------------------------------------------

export async function deliveryAction(form: FormData) {
  const user = await signedIn();
  const id = Number(form.get("id")), intent = str(form, "intent");
  await run(back(form, `${BASE}/queue`), async () => {
    if (intent === "now") return S.sendDeliveryNow(id, user);
    if (intent === "cancel") return S.cancelDelivery(id, user);
    if (intent === "published") return S.markDeliveryPosted(id, str(form, "reference"), user);
    if (intent === "move") {
      const at = parseInput(str(form, "at"));
      if (!at) throw new Error("Choose the new date and time.");
      return S.rescheduleDelivery(id, at, user);
    }
    throw new Error("Unknown action.");
  });
}

export async function addSlots(form: FormData) {
  const user = await signedIn();
  await run(back(form, `${BASE}/queue`), async () => {
    await S.requireApprover(user);
    const time = str(form, "time"), days = form.getAll("weekday").map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
    if (!fromPk("2030-01-01", time)) throw new Error("Choose a time.");
    if (!days.length) throw new Error("Tick at least one day.");
    // The timetable is shared; the table still wants a category, so it is filed under the first.
    const bId = await businessId(SLUGS[0]);
    await db.insert(socialSlots).values(days.map((weekday) => ({ businessId: bId, weekday, time }))).onConflictDoNothing();
    return "Posting times saved.";
  });
}
export async function removeSlot(form: FormData) {
  const user = await signedIn();
  await run(back(form, `${BASE}/queue`), async () => {
    await S.requireApprover(user);
    const [slot] = await db.select().from(socialSlots).where(eq(socialSlots.id, Number(form.get("id")) || 0));
    // Older rows may hold the same time once per category; they are one time now.
    if (slot) await db.delete(socialSlots).where(and(eq(socialSlots.weekday, slot.weekday), eq(socialSlots.time, slot.time)));
    return "Posting time removed. Posts already queued keep their time.";
  });
}

export async function runNow() {
  await signedIn();
  await run(`${BASE}/queue`, async () => {
    if ((await getSocialSettings()).paused) throw new Error("Publishing is paused. Resume it first.");
    await S.generateRepeats();
    const n = await publishDuePosts();
    return n ? `${n} due post(s) processed. See each result below.` : "Nothing is due yet.";
  });
}

export async function setPaused(form: FormData) {
  const user = await owner();
  const paused = str(form, "paused") === "1";
  await run(back(form), async () => {
    await saveSocialSettings({ paused });
    await log("info", "automation", `${user.email} ${paused ? "paused" : "resumed"} publishing`);
    return paused ? "Publishing is paused. Nothing will be sent until you resume." : "Publishing resumed.";
  });
}

// ---- Repeating schedules --------------------------------------------------------------------

export async function createSchedule(form: FormData) {
  const user = await signedIn();
  await run(`${BASE}/recurring`, async () => {
    await S.createRepeat({
      name: str(form, "name"), contentIds: ids(form, "post"), accountIds: ids(form, "account"),
      frequency: str(form, "frequency") as "daily" | "weekly" | "monthly", interval: num(form, "interval") ?? 1,
      weekdays: form.getAll("weekday").map(Number), monthDay: num(form, "monthDay"), time: str(form, "time"), startDate: str(form, "startDate"), endDate: str(form, "endDate") || null,
    }, user);
    return "Repeating schedule created. The coming posts are in the calendar.";
  });
}
export async function scheduleAction(form: FormData) {
  const user = await signedIn();
  const id = Number(form.get("id")), intent = str(form, "intent");
  await run(back(form, `${BASE}/recurring`), async () => {
    if (intent === "delete") { await S.deleteRepeat(id, user); return "Schedule deleted. Posts already published are kept."; }
    if (intent !== "pause" && intent !== "resume") throw new Error("Unknown action.");
    await S.setRepeatStatus(id, intent === "pause" ? "paused" : "active", user);
    return intent === "pause" ? "Paused. Its unsent posts were removed from the calendar." : "Resumed.";
  });
}

// ---- Media, results, accounts, settings -----------------------------------------------------

export async function deleteMedia(form: FormData) {
  await signedIn();
  await run(back(form, `${BASE}/media`), async () => { await removeMedia(Number(form.get("id")) || 0); return "Picture deleted."; });
}

export async function saveMetrics(form: FormData) {
  await signedIn();
  const id = Number(form.get("id"));
  await run(back(form, `${BASE}/results`), async () => {
    const values = { impressions: num(form, "impressions"), clicks: num(form, "clicks"), likes: num(form, "likes"), comments: num(form, "comments"), shares: num(form, "shares") };
    if (Object.values(values).every((v) => v == null)) throw new Error("Enter at least one number.");
    if (Object.values(values).some((v) => v != null && (!Number.isInteger(v) || v < 0 || v > 1_000_000_000))) throw new Error("Use whole numbers, zero or more.");
    const [post] = await db.select({ id: socialPosts.id }).from(socialPosts).where(and(eq(socialPosts.id, id), eq(socialPosts.status, "published")));
    if (!post) throw new Error("Results can be entered for published posts only.");
    // A blank box keeps the last number rather than erasing it.
    const [last] = await db.select().from(postMetrics).where(eq(postMetrics.socialPostId, id)).orderBy(desc(postMetrics.capturedAt), desc(postMetrics.id)).limit(1);
    await db.insert(postMetrics).values({ socialPostId: id, ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v ?? last?.[k as keyof typeof values] ?? null])) });
    return "Results saved.";
  });
}

/** All recent posts, or one post when the form names it. */
export async function refreshMetrics(form: FormData) {
  await signedIn();
  const id = Number(form.get("id")) || 0;
  await run(back(form, `${BASE}/results`), async () => {
    const { updated, problem } = await collectMetrics(id ? [id] : undefined);
    if (problem && !updated) throw new Error(problem);
    if (!updated) return "No numbers came from the platforms yet. New posts can take a while; for LinkedIn and Google, enter them by hand.";
    return `Numbers updated for ${updated} post(s).${problem ? ` Some failed: ${problem}` : ""}`;
  });
}

export async function saveAccount(form: FormData) {
  await owner();
  const here = back(form, `${BASE}/accounts`);
  await run(here, async () => {
    const id = Number(form.get("id")) || 0, token = str(form, "token"), status = str(form, "status") || "active";
    const name = str(form, "accountName"), expires = str(form, "expiresAt");
    if (!name) throw new Error("Give the account a name.");
    if (!["active", "reconnect", "disabled"].includes(status)) throw new Error("Unknown status.");
    const secret = token ? encrypt(token) : undefined;
    const values = { accountName: name, externalId: str(form, "externalId") || null, expiresAt: pkTime(expires ? `${expires}T00:00` : ""), ...(secret ? { accessTokenEncrypted: secret, lastError: null } : {}) };
    if (id) await db.update(socialAccounts).set({ ...values, status: secret ? "active" : status }).where(eq(socialAccounts.id, id));
    else {
      const platform = str(form, "platform");
      if (!isPlatform(platform)) throw new Error("Choose a platform.");
      const [have] = await db.select({ id: socialAccounts.id }).from(socialAccounts).where(and(eq(socialAccounts.platform, platform), ne(socialAccounts.status, "disabled"))).limit(1);
      if (have) throw new Error(`The company already has a ${platformLabel(platform)} account. Change that one instead.`);
      // One account for the whole company; the table still wants a category, so it is filed under the first.
      await db.insert(socialAccounts).values({ ...values, businessId: await businessId(SLUGS[0]), shared: true, platform });
    }
    return "Account saved. Tokens are stored encrypted.";
  });
}
export async function testAccountAction(form: FormData) {
  await owner();
  await run(back(form, `${BASE}/accounts`), async () => {
    const r = await checkAccount(Number(form.get("id")) || 0);
    if (!r.ok) throw new Error(r.message);
    return r.message;
  });
}
export async function removeAccount(form: FormData) {
  await owner();
  await run(back(form, `${BASE}/accounts`), () => S.removeSocialAccount(Number(form.get("id")) || 0));
}

export async function saveAutomationSettings(form: FormData) {
  await owner();
  await run(`${BASE}/settings`, async () => {
    const whole = (k: string, min: number, max: number, label: string) => {
      const v = num(form, k);
      if (v == null || !Number.isInteger(v) || v < min || v > max) throw new Error(`${label}: enter a whole number from ${min} to ${max}.`);
      return v;
    };
    const current = await getSocialSettings(), autoDraftBlog = form.get("autoDraftBlog") === "on";
    await saveSocialSettings({
      requireOwnerApproval: form.get("requireOwnerApproval") === "on", maxAttempts: whole("maxAttempts", 1, 5, "Attempts"),
      lateLimitHours: whole("lateLimitHours", 1, 720, "Hours late"), tokenWarnDays: whole("tokenWarnDays", 1, 60, "Warning days"),
      notifyTelegram: form.get("notifyTelegram") === "on", notifyEmail: form.get("notifyEmail") === "on",
      autoDraftBlog, autoDraftSince: autoDraftBlog ? (current.autoDraftBlog ? current.autoDraftSince : new Date().toISOString()) : null,
      hashtags: Object.fromEntries(SLUGS.map((s) => [s, str(form, `hashtags:${s}`).slice(0, 600)])),
    });
    return "Settings saved.";
  });
}
