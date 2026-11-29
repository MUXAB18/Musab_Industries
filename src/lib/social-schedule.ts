// What a person (or an automation) may do with a social post: write, approve, schedule, repeat.
// Every function throws an Error whose message is fit to show on screen.
import { and, eq, inArray, ne, or, sql } from "drizzle-orm";
import { db, businesses as businessRows, contentItems, socialAccounts, socialPosts, socialRecurring, socialSlots, blogPosts } from "@/db";
import { isSlug, siteUrl, type Slug } from "@/config/businesses";
import { businessId } from "./leads";
import { findClaims, claimError } from "./claims";
import { getVerifiedClaims } from "./settings";
import { getSocialSettings, type SocialSettings } from "./social-settings";
import { alert, linkFor, logEvent, mediaOf, publishDuePosts, textFor, versionOf } from "./social";
import { mediaFacts, missingMedia, validMediaUrl } from "./social-media";
import { PLATFORM, PLATFORMS, isPlatform, platformLabel, problems } from "./social-platforms";
import { fromPk, nextSlot, occurrences, pkClock, pkDay, type Repeat } from "./social-time";

export type Actor = { email: string; role: string };
export type PlanMode = "none" | "now" | "at" | "queue";
type Item = typeof contentItems.$inferSelect;
type Account = typeof socialAccounts.$inferSelect;
type Exec = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export const canApprove = (actor: Actor, s: SocialSettings) => actor.role === "owner" || !s.requireOwnerApproval;
export async function requireApprover(actor: Actor) {
  if (!canApprove(actor, await getSocialSettings())) throw new Error("Only the owner can do that.");
}
const UNSENT = ["scheduled", "failed", "ready_to_copy"];
const when = (d: Date) => `${pkDay(d)} ${pkClock(d)}`;
/** Slightly in the past, so a database clock a moment behind this server still sees the post as due. */
const dueNow = () => new Date(Date.now() - 5_000);

export async function loadPost(id: number) {
  const [row] = await db.select({ item: contentItems, slug: businessRows.slug }).from(contentItems)
    .innerJoin(businessRows, eq(businessRows.id, contentItems.businessId))
    .where(and(eq(contentItems.id, id), eq(contentItems.kind, "social_post")));
  if (!row) throw new Error("That post no longer exists.");
  return { item: row.item, slug: row.slug as Slug };
}

/** The company has one account per platform, and every category posts to them. */
export const accountsFor = () => db.select().from(socialAccounts).where(ne(socialAccounts.status, "disabled")).orderBy(socialAccounts.id);

const chosen = async (ids: number[]) => (await accountsFor()).filter((a) => ids.includes(a.id));

/** Throws with every reason the chosen platforms would refuse the post. */
export async function assertSendable(item: Item, slug: Slug, accounts: Account[]) {
  const list = mediaOf(item);
  if ((await missingMedia(list)).length) throw new Error("A picture on this post was deleted.");
  const media = await mediaFacts(list);
  const out = new Set(accounts.flatMap((a) => problems(a.platform, { text: textFor(item, a.platform), link: linkFor(item, slug, a.platform), media })));
  if (out.size) throw new Error([...out].join(" "));
}

export const repeatsUsing = (itemId: number) =>
  db.select().from(socialRecurring).where(and(ne(socialRecurring.status, "ended"), sql`${socialRecurring.contentIds} @> ${JSON.stringify([itemId])}::jsonb`));

/** A post stays "scheduled" only while something is still waiting to go out. */
export async function settle(contentId: number) {
  const rows = await db.select({ status: socialPosts.status }).from(socialPosts).where(eq(socialPosts.contentItemId, contentId));
  if (rows.some((r) => r.status === "scheduled" || r.status === "publishing")) return;
  const status = rows.some((r) => r.status === "published") ? "published" : "approved";
  await db.update(contentItems).set({ status, ...(status === "approved" ? { scheduledAt: null } : {}) })
    .where(and(eq(contentItems.id, contentId), eq(contentItems.status, "scheduled")));
}

export type DraftInput = {
  id?: number | null; business: string; title: string; body: string; variants: Record<string, string>; media: string[];
  addLink: boolean; accounts: number[]; mode: PlanMode; at?: Date | null; aiGenerated?: boolean;
};

const clean = (s: string) => s.replace(/\r\n/g, "\n").trim();

/** Save as a draft or send for approval. Changing the words or pictures withdraws any earlier approval. */
export async function savePost(input: DraftInput, actor: Actor, intent: "draft" | "review") {
  const existing = input.id ? await loadPost(input.id) : null;
  const slug = existing?.slug ?? input.business;
  if (!isSlug(slug)) throw new Error("Choose a category.");
  const bId = existing?.item.businessId ?? (await businessId(slug));
  const body = clean(input.body);
  if (!body) throw new Error("Write the post text.");
  const title = clean(input.title) || body.split("\n")[0].slice(0, 60);
  const variants = Object.fromEntries(Object.entries(input.variants).filter(([k, v]) => isPlatform(k) && clean(v)).map(([k, v]) => [k, clean(v)]));
  const media = [...new Set(input.media.map((m) => m.trim()).filter(Boolean))];
  if (media.length > 10) throw new Error("Use 10 pictures at most.");
  if (media.some((m) => !validMediaUrl(m))) throw new Error("A picture address must come from the media library or start with https://");
  if (input.mode === "at" && !input.at) throw new Error("Choose the date and time.");
  const accounts = await chosen(input.accounts);
  const plan = { accounts: accounts.map((a) => a.id), mode: input.mode, at: input.mode === "at" ? input.at!.toISOString() : null };
  const next = { title, body, variants: Object.keys(variants).length ? variants : null, media, mediaUrl: null, addLink: input.addLink, plan, platform: accounts[0]?.platform ?? existing?.item.platform ?? null };

  let id: number;
  if (!existing) {
    const [row] = await db.insert(contentItems).values({ ...next, businessId: bId, kind: "social_post", status: intent, aiGenerated: !!input.aiGenerated, createdBy: actor.email }).returning({ id: contentItems.id });
    id = row.id;
  } else {
    const old = existing.item;
    id = old.id;
    const posts = await db.select({ status: socialPosts.status }).from(socialPosts).where(eq(socialPosts.contentItemId, id));
    if (posts.some((p) => p.status === "publishing")) throw new Error("This post is being published right now. Try again in a minute.");
    if (posts.some((p) => p.status === "published") && !(await repeatsUsing(id)).length) throw new Error("This post has been published. Duplicate it to post again.");
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    const sorted = (v: Record<string, string> | null) => (v ? Object.entries(v).sort() : null);
    const changed = old.title !== next.title || old.body !== next.body || old.addLink !== next.addLink || !same(sorted(old.variants), sorted(next.variants)) || !same(mediaOf(old), next.media);
    if (changed) await db.delete(socialPosts).where(and(eq(socialPosts.contentItemId, id), inArray(socialPosts.status, UNSENT)));
    const keepApproval = !changed && !!old.approvedAt;
    await db.update(contentItems).set({ ...next, ...(keepApproval ? {} : { status: intent, approvedAt: null, approvedBy: null, scheduledAt: null, publishedAt: null, reviewNote: null }) }).where(eq(contentItems.id, id));
    if (keepApproval) return id;
  }
  if (intent === "review") {
    const message = `"${title}" is waiting for approval.`;
    if (canApprove(actor, await getSocialSettings())) await logEvent(message, { contentItemId: id, actor: actor.email });
    else await alert(message, { level: "info", contentItemId: id, actor: actor.email });
  } else await logEvent(`Draft saved: "${title}".`, { contentItemId: id, actor: actor.email });
  return id;
}

/** Puts a post on accounts at a time. An account that already published it is skipped. */
async function place(contentId: number, accounts: Account[], at: Date, exec: Exec = db) {
  const ids: number[] = [];
  for (const a of accounts) {
    const [row] = await exec.insert(socialPosts).values({ contentItemId: contentId, socialAccountId: a.id, scheduledAt: at })
      .onConflictDoUpdate({
        target: [socialPosts.contentItemId, socialPosts.socialAccountId], targetWhere: sql`slot_at is null`,
        set: { scheduledAt: at, status: "scheduled", error: null, attempts: 0, nextAttemptAt: null },
        setWhere: inArray(socialPosts.status, [...UNSENT, "cancelled"]),
      }).returning({ id: socialPosts.id });
    if (row) ids.push(row.id);
  }
  if (ids.length) await exec.update(contentItems).set({ status: "scheduled", scheduledAt: at }).where(and(eq(contentItems.id, contentId), inArray(contentItems.status, ["approved", "scheduled"])));
  return ids;
}

async function ready(contentId: number, accountIds: number[]) {
  const { item, slug } = await loadPost(contentId);
  if (!item.approvedAt || !["approved", "scheduled", "published"].includes(item.status)) throw new Error("Approve the post before scheduling it.");
  const accounts = await chosen(accountIds);
  if (!accounts.length) throw new Error("Choose at least one account.");
  await assertSendable(item, slug, accounts);
  return { item, slug, accounts };
}
const skipped = (n: number) => (n ? ` ${n} account(s) already have this post.` : "");

export async function schedulePost(contentId: number, accountIds: number[], at: Date | "now", actor: Actor) {
  const { item, accounts } = await ready(contentId, accountIds);
  const now = at === "now", time = now ? dueNow() : at;
  if (!now && time.getTime() < Date.now() - 60_000) throw new Error("That time has passed.");
  const ids = await place(contentId, accounts, time);
  if (!ids.length) throw new Error("Those accounts already have this post. Duplicate it to post again.");
  await logEvent(`"${item.title}" ${now ? "sent to publish now" : `scheduled for ${when(time)}`} on ${ids.length} account(s).`, { contentItemId: contentId, actor: actor.email });
  if (!now) return `Scheduled for ${when(time)} on ${ids.length} account(s).${skipped(accounts.length - ids.length)}`;
  await publishDuePosts({ ids });
  return `${await outcome(ids)}${skipped(accounts.length - ids.length)}`;
}

/** Says plainly what happened to posts we just tried to send. */
async function outcome(ids: number[]) {
  const rows = await db.select({ status: socialPosts.status }).from(socialPosts).where(inArray(socialPosts.id, ids));
  if ((await getSocialSettings()).paused) return "Saved to the queue. Publishing is paused, so nothing has been sent.";
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const parts = [[count("published"), "published"], [count("ready_to_copy"), "ready to copy and post by hand"], [count("scheduled"), "waiting to be sent"], [count("publishing"), "still sending"], [count("failed"), "failed (see the reason below)"]] as const;
  return `${parts.filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(", ") || "Nothing was sent"}.`;
}

/** Uses the next weekly posting time that is free on all the chosen accounts. */
export async function queuePost(contentId: number, accountIds: number[], actor: Actor) {
  const { item, accounts } = await ready(contentId, accountIds);
  // One timetable for the whole company.
  const slots = await db.select().from(socialSlots);
  if (!slots.length) throw new Error("Add posting times on the Queue page first.");
  const at = await db.transaction(async (tx) => {
    // One queue placement at a time, so two posts never take the same slot.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('social-queue'))`);
    const busy = await tx.select({ at: socialPosts.scheduledAt }).from(socialPosts).where(and(
      inArray(socialPosts.socialAccountId, accounts.map((a) => a.id)), ne(socialPosts.status, "cancelled"), ne(socialPosts.contentItemId, contentId), sql`${socialPosts.scheduledAt} > now()`));
    const free = nextSlot(slots, new Date(Date.now() + 60_000), new Set(busy.map((b) => +b.at)));
    if (!free) throw new Error("Every posting time in the next four months is taken.");
    const ids = await place(contentId, accounts, free, tx);
    if (!ids.length) throw new Error("Those accounts already have this post. Duplicate it to post again.");
    return free;
  });
  await logEvent(`"${item.title}" added to the queue for ${when(at)}.`, { contentItemId: contentId, actor: actor.email });
  return `Added to the queue for ${when(at)}.`;
}

/** Approve, then carry out the plan chosen when the post was written. */
export async function approvePost(id: number, actor: Actor, seen?: string) {
  await requireApprover(actor);
  const { item, slug } = await loadPost(id);
  const changedSince = "This post changed after you opened it. Read it again, then approve.";
  if (seen && seen !== versionOf(item)) throw new Error(changedSince);
  if (!["draft", "review"].includes(item.status)) throw new Error(item.status === "rejected" ? "Edit the rejected post and save it before approving." : "This post is already approved.");
  const claims = findClaims([item.title, item.body, ...Object.values(item.variants ?? {})].join("\n"), await getVerifiedClaims());
  if (claims.length) throw new Error(claimError(claims));
  const plan = item.plan ?? { accounts: [], mode: "none" as const };
  const accounts = await chosen(plan.accounts);
  if (accounts.length) await assertSendable(item, slug, accounts);
  const done = await db.update(contentItems).set({ status: "approved", approvedAt: new Date(), approvedBy: actor.email, reviewNote: null })
    .where(and(eq(contentItems.id, id), inArray(contentItems.status, ["draft", "review"]), eq(contentItems.title, item.title), eq(contentItems.body, item.body))).returning({ id: contentItems.id });
  if (!done.length) throw new Error(changedSince);
  await logEvent(`Approved: "${item.title}".`, { contentItemId: id, actor: actor.email });
  await generateRepeats();
  const ids = accounts.map((a) => a.id);
  if (!ids.length || plan.mode === "none") return "Approved. Choose when to post it.";
  try {
    if (plan.mode === "now") return `Approved. ${await schedulePost(id, ids, "now", actor)}`;
    if (plan.mode === "queue") return `Approved. ${await queuePost(id, ids, actor)}`;
    const at = new Date(plan.at ?? 0);
    if (at.getTime() < Date.now() - 60_000) return "Approved, but the chosen time has passed. Pick a new time.";
    return `Approved. ${await schedulePost(id, ids, at, actor)}`;
  } catch (e) { return `Approved, but not scheduled: ${e instanceof Error ? e.message : e}`; }
}

/** "changes" returns it to the writer with a note; "reject" shelves it. Both stop anything unsent. */
export async function declinePost(id: number, actor: Actor, note: string, kind: "changes" | "reject") {
  await requireApprover(actor);
  const { item } = await loadPost(id);
  await db.delete(socialPosts).where(and(eq(socialPosts.contentItemId, id), inArray(socialPosts.status, UNSENT)));
  await db.update(contentItems).set({ status: kind === "reject" ? "rejected" : "draft", approvedAt: null, approvedBy: null, scheduledAt: null, reviewNote: note.trim().slice(0, 500) || null }).where(eq(contentItems.id, id));
  await logEvent(`${kind === "reject" ? "Rejected" : "Sent back for changes"}: "${item.title}"${note.trim() ? ` (${note.trim()})` : ""}.`, { contentItemId: id, actor: actor.email });
  return kind === "reject" ? "Rejected. It will not be published." : "Sent back for changes.";
}

export async function duplicatePost(id: number, actor: Actor) {
  const { item } = await loadPost(id);
  const [row] = await db.insert(contentItems).values({
    businessId: item.businessId, kind: "social_post", platform: item.platform, title: `${item.title} (copy)`.slice(0, 200), body: item.body, variants: item.variants,
    media: mediaOf(item), addLink: item.addLink, linkUrl: item.linkUrl, plan: { accounts: item.plan?.accounts ?? [], mode: "none" }, aiGenerated: item.aiGenerated, createdBy: actor.email,
  }).returning({ id: contentItems.id });
  return row.id;
}

export async function deletePost(id: number, actor: Actor) {
  const { item } = await loadPost(id);
  if (item.approvedAt) await requireApprover(actor);
  const [sent] = await db.select({ id: socialPosts.id }).from(socialPosts).where(and(eq(socialPosts.contentItemId, id), inArray(socialPosts.status, ["published", "publishing"]))).limit(1);
  if (sent) throw new Error("Published posts are kept for the record.");
  if ((await repeatsUsing(id)).length) throw new Error("A repeating schedule uses this post. Delete that schedule first.");
  await db.delete(contentItems).where(eq(contentItems.id, id));
  await logEvent(`Deleted: "${item.title}".`, { actor: actor.email });
}

// ---- Single scheduled posts ----------------------------------------------------------------

async function loadDelivery(id: number, allowed: string[]) {
  const [row] = await db.select({ post: socialPosts, item: contentItems, acc: socialAccounts }).from(socialPosts)
    .innerJoin(contentItems, eq(contentItems.id, socialPosts.contentItemId))
    .innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId))
    .where(eq(socialPosts.id, id));
  if (!row || !allowed.includes(row.post.status)) throw new Error("That post has changed since the page loaded. Check it again.");
  return row;
}
/** The status condition stops a button press racing the scheduler. */
async function change(id: number, allowed: string[], v: Partial<typeof socialPosts.$inferInsert>) {
  const rows = await db.update(socialPosts).set(v).where(and(eq(socialPosts.id, id), inArray(socialPosts.status, allowed))).returning({ id: socialPosts.id });
  if (!rows.length) throw new Error("That post has changed since the page loaded. Check it again.");
}
const MOVABLE = [...UNSENT, "cancelled"];

export async function rescheduleDelivery(id: number, at: Date, actor: Actor) {
  const { item } = await loadDelivery(id, MOVABLE);
  if (!item.approvedAt) throw new Error("Approve the post again before scheduling it.");
  if (at.getTime() < Date.now() - 60_000) throw new Error("That time has passed.");
  await change(id, MOVABLE, { scheduledAt: at, status: "scheduled", error: null, attempts: 0, nextAttemptAt: null });
  await db.update(contentItems).set({ status: "scheduled", scheduledAt: at }).where(and(eq(contentItems.id, item.id), eq(contentItems.status, "approved")));
  await logEvent(`"${item.title}" moved to ${when(at)}.`, { contentItemId: item.id, actor: actor.email });
  return `Moved to ${when(at)}.`;
}

export async function sendDeliveryNow(id: number, actor: Actor) {
  const { item, acc } = await loadDelivery(id, MOVABLE);
  if (!item.approvedAt) throw new Error("Approve the post again before sending it.");
  if (acc.status === "reconnect") throw new Error(`Reconnect "${acc.accountName}" first.`);
  if ((await getSocialSettings()).paused) throw new Error("Publishing is paused. Resume it first.");
  await change(id, MOVABLE, { scheduledAt: dueNow(), status: "scheduled", error: null, attempts: 0, nextAttemptAt: null });
  await logEvent(`"${item.title}" sent to publish now on ${acc.accountName}.`, { contentItemId: item.id, actor: actor.email });
  await publishDuePosts({ ids: [id] });
  await settle(item.id);
  return outcome([id]);
}

export async function cancelDelivery(id: number, actor: Actor) {
  const { post, item, acc } = await loadDelivery(id, UNSENT);
  // A cancelled repeat is kept as a marker so the schedule does not create it again.
  if (post.recurringId && post.slotAt) await change(id, UNSENT, { status: "cancelled", error: null, nextAttemptAt: null });
  else if (!(await db.delete(socialPosts).where(and(eq(socialPosts.id, id), inArray(socialPosts.status, UNSENT))).returning({ id: socialPosts.id })).length) throw new Error("That post has changed since the page loaded. Check it again.");
  await settle(item.id);
  await logEvent(`"${item.title}" removed from the schedule for ${acc.accountName}.`, { contentItemId: item.id, actor: actor.email });
  return "Removed from the schedule.";
}

export async function markDeliveryPosted(id: number, reference: string, actor: Actor) {
  const { item, acc } = await loadDelivery(id, ["ready_to_copy", "failed"]);
  const ref = reference.trim().slice(0, 500), isUrl = /^https:\/\/\S+$/.test(ref);
  await change(id, ["ready_to_copy", "failed"], { status: "published", publishedAt: new Date(), externalUrl: isUrl ? ref : null, externalPostId: !isUrl && ref ? ref : null, error: null, nextAttemptAt: null });
  await db.update(contentItems).set({ status: "published", publishedAt: new Date() }).where(eq(contentItems.id, item.id));
  await logEvent(`"${item.title}" marked as posted by hand on ${acc.accountName}.`, { contentItemId: item.id, actor: actor.email });
  return "Marked as published.";
}

/** Deletes an account, or keeps it disabled when it has published history. */
export async function removeSocialAccount(id: number) {
  const [used] = await db.select({ id: socialPosts.id }).from(socialPosts).where(and(eq(socialPosts.socialAccountId, id), eq(socialPosts.status, "published"))).limit(1);
  const affected = await db.select({ id: socialPosts.contentItemId }).from(socialPosts).where(eq(socialPosts.socialAccountId, id));
  if (used) {
    await db.delete(socialPosts).where(and(eq(socialPosts.socialAccountId, id), inArray(socialPosts.status, [...UNSENT, "cancelled"])));
    await db.update(socialAccounts).set({ status: "disabled", accessTokenEncrypted: null }).where(eq(socialAccounts.id, id));
  } else await db.delete(socialAccounts).where(eq(socialAccounts.id, id));
  for (const content of new Set(affected.map((a) => a.id))) await settle(content);
  return used ? "Account disabled and token removed. Its post history is kept." : "Account removed, with its scheduled posts.";
}

// ---- Repeating schedules -------------------------------------------------------------------

const HORIZON_DAYS = 35;
export const asRepeat = (r: typeof socialRecurring.$inferSelect): Repeat =>
  ({ frequency: r.frequency, interval: r.interval, weekdays: r.weekdays, monthDay: r.monthDay, time: r.time, startDate: r.startDate, endDate: r.endDate });

/** Creates the coming occurrences so they show in the calendar. Safe to run any number of times. */
export async function generateRepeats(now = new Date()) {
  const rules = await db.select().from(socialRecurring).where(eq(socialRecurring.status, "active"));
  let made = 0;
  for (const rule of rules) {
    if (rule.endDate && rule.endDate < pkDay(now)) { await db.update(socialRecurring).set({ status: "ended" }).where(eq(socialRecurring.id, rule.id)); continue; }
    const due = occurrences(asRepeat(rule), new Date(+now - 5 * 60_000), new Date(+now + HORIZON_DAYS * 86_400_000));
    if (!due.length) continue;
    const items = await db.select().from(contentItems).where(inArray(contentItems.id, rule.contentIds));
    const accounts = await chosen(rule.accountIds);
    for (const { at, index } of due) {
      const item = items.find((i) => i.id === rule.contentIds[index % rule.contentIds.length]);
      // An edited post waits here until it is approved again.
      if (!item?.approvedAt || !["approved", "scheduled", "published"].includes(item.status)) continue;
      for (const a of accounts) {
        const rows = await db.insert(socialPosts).values({ contentItemId: item.id, socialAccountId: a.id, scheduledAt: at, slotAt: at, recurringId: rule.id })
          .onConflictDoNothing().returning({ id: socialPosts.id });
        made += rows.length;
        if (rows.length && item.status === "approved") await db.update(contentItems).set({ status: "scheduled", scheduledAt: at }).where(and(eq(contentItems.id, item.id), eq(contentItems.status, "approved")));
      }
    }
  }
  return made;
}

export type RepeatInput = Repeat & { name: string; contentIds: number[]; accountIds: number[] };

export async function createRepeat(input: RepeatInput, actor: Actor) {
  await requireApprover(actor);
  const name = input.name.trim().slice(0, 100);
  if (!name) throw new Error("Give the schedule a name.");
  if (!["daily", "weekly", "monthly"].includes(input.frequency)) throw new Error("Choose how often.");
  if (!Number.isInteger(input.interval) || input.interval < 1 || input.interval > 52) throw new Error("Repeat every 1 to 52 days, weeks or months.");
  const weekdays = [...new Set(input.weekdays)].filter((d) => d >= 0 && d <= 6).sort();
  if (input.frequency === "weekly" && !weekdays.length) throw new Error("Choose at least one day of the week.");
  const monthDay = input.frequency === "monthly" ? input.monthDay : null;
  if (monthDay != null && !(Number.isInteger(monthDay) && monthDay >= 1 && monthDay <= 31)) throw new Error("The day of the month is 1 to 31.");
  if (!fromPk(input.startDate, input.time)) throw new Error("Choose a start date and a time.");
  if (input.endDate && !fromPk(input.endDate, input.time)) throw new Error("The end date is not valid.");
  if (input.endDate && input.endDate < input.startDate) throw new Error("The end date is before the start date.");
  if (!input.contentIds.length) throw new Error("Choose at least one approved post.");
  const accounts = await chosen(input.accountIds);
  if (!accounts.length) throw new Error("Choose at least one account.");
  let bId = 0; // the first post's category stands for the schedule; posts may come from any of them
  for (const id of input.contentIds) {
    const { item, slug } = await loadPost(id);
    bId ||= item.businessId;
    if (!item.approvedAt) throw new Error(`Approve "${item.title}" first.`);
    await assertSendable(item, slug, accounts);
  }
  const rule: Repeat = { frequency: input.frequency, interval: input.interval, weekdays, monthDay, time: input.time, startDate: input.startDate, endDate: input.endDate || null };
  if (!occurrences(rule, new Date(), new Date(Date.now() + 3 * 366 * 86_400_000), 1).length) throw new Error("This schedule has no times left in the future.");
  const [row] = await db.insert(socialRecurring).values({ ...rule, businessId: bId, name, contentIds: input.contentIds, accountIds: accounts.map((a) => a.id) }).returning({ id: socialRecurring.id });
  await logEvent(`Repeating schedule "${name}" created.`, { actor: actor.email });
  await generateRepeats();
  return row.id;
}

/** Removes a rule's unsent occurrences and tidies the posts they came from. */
async function clearOccurrences(ruleId: number, statuses: string[]) {
  const rows = await db.delete(socialPosts).where(and(eq(socialPosts.recurringId, ruleId), inArray(socialPosts.status, statuses))).returning({ contentItemId: socialPosts.contentItemId });
  for (const id of new Set(rows.map((r) => r.contentItemId))) await settle(id);
}

export async function setRepeatStatus(id: number, status: "active" | "paused", actor: Actor) {
  await requireApprover(actor);
  const [rule] = await db.update(socialRecurring).set({ status }).where(and(eq(socialRecurring.id, id), ne(socialRecurring.status, "ended"))).returning();
  if (!rule) throw new Error("That schedule has ended or no longer exists.");
  if (status === "paused") await clearOccurrences(id, ["scheduled"]);
  else await generateRepeats();
  await logEvent(`Repeating schedule "${rule.name}" ${status === "paused" ? "paused" : "resumed"}.`, { actor: actor.email });
}

export async function deleteRepeat(id: number, actor: Actor) {
  await requireApprover(actor);
  await clearOccurrences(id, [...UNSENT, "cancelled"]);
  const [rule] = await db.delete(socialRecurring).where(eq(socialRecurring.id, id)).returning();
  if (rule) await logEvent(`Repeating schedule "${rule.name}" deleted.`, { actor: actor.email });
}

// ---- Automations that write drafts ---------------------------------------------------------

/** Each newly published website article gets a social draft that waits for approval. */
export async function draftFromArticles() {
  const s = await getSocialSettings();
  if (!s.autoDraftBlog || !s.autoDraftSince) return 0;
  const rows = await db.select({ item: contentItems, slug: businessRows.slug }).from(contentItems)
    .innerJoin(businessRows, eq(businessRows.id, contentItems.businessId))
    .where(and(eq(contentItems.kind, "blog_post"), eq(contentItems.status, "published"), sql`${contentItems.publishedAt} >= ${s.autoDraftSince}::timestamptz`,
      sql`not exists (select 1 from content_items d where d.source_key = 'blog:' || ${contentItems.id})`));
  let made = 0;
  for (const { item, slug } of rows) {
    const accounts = (await accountsFor()).filter((a) => isPlatform(a.platform) && !PLATFORM[a.platform].needsMedia);
    const title = `Article: ${item.title}`.slice(0, 200), summary = item.excerpt || item.body.replace(/^#+.*$/gm, "").trim().replace(/\s+/g, " ").slice(0, 200);
    const [row] = await db.insert(contentItems).values({
      businessId: item.businessId, kind: "social_post", platform: accounts[0]?.platform ?? null, title, body: `${item.title}\n\n${summary}`, media: [],
      addLink: true, linkUrl: `${siteUrl(slug as Slug)}/blog/${item.slug}`, plan: { accounts: accounts.map((a) => a.id), mode: "queue" },
      status: "review", aiGenerated: false, sourceKey: `blog:${item.id}`, createdBy: "automation",
    }).onConflictDoNothing({ target: contentItems.sourceKey }).returning({ id: contentItems.id });
    if (!row) continue;
    made++;
    await alert(`A social draft for the article "${item.title}" is waiting for approval.`, { level: "info", contentItemId: row.id });
  }
  // Posts written in the SEO panel get the same draft once they are live.
  const own = await db.select({ post: blogPosts, slug: businessRows.slug }).from(blogPosts).innerJoin(businessRows, eq(businessRows.id, blogPosts.businessId))
    .where(and(sql`${blogPosts.status} in ('published','scheduled') and ${blogPosts.publishAt} <= now() and ${blogPosts.publishAt} >= ${s.autoDraftSince}::timestamptz`,
      sql`not exists (select 1 from content_items d where d.source_key = 'post:' || ${blogPosts.id})`));
  for (const { post, slug } of own) {
    const accounts = (await accountsFor()).filter((a) => isPlatform(a.platform) && !PLATFORM[a.platform].needsMedia);
    const title = `Article: ${post.title}`.slice(0, 200);
    const [row] = await db.insert(contentItems).values({
      businessId: post.businessId, kind: "social_post", platform: accounts[0]?.platform ?? null, title, body: `${post.title}\n\n${post.excerpt}`.trim(), media: [],
      addLink: true, linkUrl: `${siteUrl(slug as Slug)}/blog/${post.slug}`, plan: { accounts: accounts.map((a) => a.id), mode: "queue" },
      status: "review", aiGenerated: false, sourceKey: `post:${post.id}`, createdBy: "automation",
    }).onConflictDoNothing({ target: contentItems.sourceKey }).returning({ id: contentItems.id });
    if (!row) continue;
    made++;
    await alert(`A social draft for the article "${post.title}" is waiting for approval.`, { level: "info", contentItemId: row.id });
  }
  return made;
}

/** A small CSV reader: quoted cells, doubled quotes and line breaks inside quotes. */
export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (quoted) throw new Error("A quoted cell is never closed.");
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export const CSV_COLUMNS = ["category", "platforms", "date", "time", "text", "image", "title"];
const MAX_ROWS = 100;

/** Imports many posts as drafts waiting for approval. All rows are good, or nothing is saved. */
export async function importPosts(csv: string, actor: Actor) {
  const [head, ...rows] = parseCsv(csv);
  const columns = (head ?? []).map((h) => h.trim().toLowerCase());
  // Files made before the rename call the first column "business".
  const first = columns.includes("category") ? "category" : "business";
  if (!columns.includes(first) || !columns.includes("text")) throw new Error(`The first line must name the columns: ${CSV_COLUMNS.join(",")}`);
  if (!rows.length) throw new Error("There are no posts under the column names.");
  if (rows.length > MAX_ROWS) throw new Error(`Import ${MAX_ROWS} posts at a time at most.`);
  const verified = await getVerifiedClaims(), errors: string[] = [], ready: (typeof contentItems.$inferInsert)[] = [];
  for (const [n, cells] of rows.entries()) {
    const get = (k: string) => (cells[columns.indexOf(k)] ?? "").trim();
    try {
      const slug = get(first).toLowerCase(), body = clean(get("text"));
      if (!isSlug(slug)) throw new Error("category must be clothing, leather or surgical.");
      if (!body) throw new Error("text is empty.");
      const bId = await businessId(slug);
      const wanted = get("platforms").toLowerCase().split(/[;|\s]+/).filter(Boolean);
      const unknown = wanted.filter((w) => !(PLATFORMS as readonly string[]).includes(w));
      if (unknown.length) throw new Error(`unknown platform ${unknown.join(", ")} (use ${PLATFORMS.join(", ")}).`);
      const all = await accountsFor();
      const accounts = wanted.length ? all.filter((a) => wanted.includes(a.platform)) : all;
      const none = wanted.filter((w) => !all.some((a) => a.platform === w));
      if (none.length) throw new Error(`no ${none.map(platformLabel).join(", ")} account is set up.`);
      const date = get("date"), time = get("time");
      const at = date || time ? fromPk(date, time) : null;
      if ((date || time) && !at) throw new Error("give both date (YYYY-MM-DD) and time (HH:MM), or neither.");
      if (at && at.getTime() < Date.now()) throw new Error("that time has passed.");
      const image = get("image"), media = image ? [image] : [];
      if (image && !validMediaUrl(image)) throw new Error("image must start with https://");
      const claims = findClaims(`${get("title")}\n${body}`, verified);
      if (claims.length) throw new Error(claimError(claims));
      const issues = [...new Set(accounts.flatMap((a) => problems(a.platform, { text: body, media: media.map((url) => ({ url })) })))];
      if (issues.length) throw new Error(issues.join(" "));
      ready.push({
        businessId: bId, kind: "social_post", platform: accounts[0]?.platform ?? null, title: get("title") || body.split("\n")[0].slice(0, 60), body, media,
        plan: { accounts: accounts.map((a) => a.id), mode: at ? "at" : "queue", at: at?.toISOString() ?? null }, status: "review", aiGenerated: false, createdBy: actor.email,
      });
    } catch (e) { errors.push(`Row ${n + 2}: ${e instanceof Error ? e.message : e}`); }
  }
  if (errors.length) throw new Error(`Nothing was imported. ${errors.slice(0, 8).join(" ")}${errors.length > 8 ? ` And ${errors.length - 8} more.` : ""}`);
  await db.insert(contentItems).values(ready);
  await logEvent(`${ready.length} post(s) imported and waiting for approval.`, { actor: actor.email });
  return ready.length;
}
