// Checks for the social automation pages. Run as part of npm test, on the same throwaway database.
// Every platform request is answered by the stub in acceptance.ts, so nothing is posted anywhere.
import assert from "node:assert/strict";
import { and, asc, eq, sql } from "drizzle-orm";

type Check = (name: string, fn: () => Promise<void>) => Promise<void>;
type Sent = { url: string; body: any }[];
type Platform = (h: ((url: string, init: any) => Response | undefined) | null) => void;

export async function socialChecks(check: Check, sent: Sent, platform: Platform) {
  const d = await import("../src/db");
  const Social = await import("../src/lib/social");
  const S = await import("../src/lib/social-schedule");
  const Settings = await import("../src/lib/social-settings");
  const Media = await import("../src/lib/social-media");
  const Time = await import("../src/lib/social-time");
  const { problems } = await import("../src/lib/social-platforms");
  const { socialReport, resultsCsv, postResults } = await import("../src/lib/social-report");
  const { businessId, createLead } = await import("../src/lib/leads");
  const { encrypt } = await import("../src/lib/crypto");
  process.env.SOCIAL_POLL_MS = "0";
  process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";

  console.log("\nSocial automation");
  const owner = { email: "owner@example.test", role: "owner" }, staff = { email: "staff@example.test", role: "staff" };
  const leather = await businessId("leather");
  // Start from an empty social side.
  await d.db.delete(d.socialPosts); await d.db.delete(d.socialRecurring); await d.db.delete(d.socialAccounts);

  const account = async (name: string, kind = "facebook", connected = true) => (await d.db.insert(d.socialAccounts)
    .values({ businessId: leather, platform: kind, accountName: name, externalId: connected ? "555" : null, accessTokenEncrypted: connected ? encrypt("token") : null }).returning())[0];
  const fb = await account("Leather page");
  const draft = (over: Partial<Parameters<typeof S.savePost>[0]> = {}) =>
    ({ business: "leather", title: "", body: "Full grain wallets for your brand.", variants: {}, media: [], addLink: true, accounts: [fb.id], mode: "none" as const, ...over });
  const approved = async (over: Parameters<typeof draft>[0] = {}) => { const id = await S.savePost(draft(over), owner, "draft"); await S.approvePost(id, owner); return id; };
  const rows = (id: number) => d.db.select().from(d.socialPosts).where(eq(d.socialPosts.contentItemId, id)).orderBy(asc(d.socialPosts.scheduledAt), asc(d.socialPosts.id));
  const item = async (id: number) => (await d.db.select().from(d.contentItems).where(eq(d.contentItems.id, id)))[0];
  const due = (id: number) => d.db.update(d.socialPosts).set({ scheduledAt: new Date(Date.now() - 1000), nextAttemptAt: null }).where(eq(d.socialPosts.id, id));
  const tokenRead = (u: string) => u.includes("fields=access_token");
  const posting = (u: string) => u.includes("graph.facebook") && !tokenRead(u);
  const graph = () => sent.filter((s) => posting(s.url));
  const inHours = (h: number) => new Date(Date.now() + h * 3_600_000);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, 0x02, 0x58, 0x03, 0x20, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]); // 800 x 600 header

  await check("platform rules, times and repeats are worked out correctly", async () => {
    assert.ok(problems("instagram", { text: "x", media: [] }).some((p) => p.includes("picture")));
    assert.ok(problems("linkedin", { text: "x".repeat(3001), media: [] }).length);
    assert.deepEqual(problems("facebook", { text: "Hello", media: [] }), []);
    assert.deepEqual(Media.jpegSize(jpeg), { width: 800, height: 600 });
    assert.equal(Media.jpegSize(Buffer.from("not a picture")), null);
    for (const bad of ["http://example.com/a.jpg", "https://localhost/a.jpg", "https://127.0.0.1/a.jpg", "https://[::1]/a.jpg", "https://printer.local/a.jpg"]) assert.equal(Media.isPublicUrl(bad), false, bad);
    assert.equal(Time.fromPk("2027-02-31", "10:00"), null);
    assert.equal(Time.fromPk("2027-03-01", "10:00")!.toISOString(), "2027-03-01T05:00:00.000Z");
    const monthly = Time.occurrences({ frequency: "monthly", interval: 1, weekdays: [], monthDay: 31, time: "09:00", startDate: "2027-01-31", endDate: null }, new Date("2027-01-01"), new Date("2027-04-30T23:00:00Z"));
    assert.deepEqual(monthly.map((o) => Time.pkDay(o.at)), ["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]);
    const weekly = { frequency: "weekly" as const, interval: 2, weekdays: [1, 4], monthDay: null, time: "09:00", startDate: "2027-03-03", endDate: "2027-03-31" };
    const all = Time.occurrences(weekly, new Date("2027-01-01"), new Date("2027-12-31"));
    assert.deepEqual(all.map((o) => Time.pkDay(o.at)), ["2027-03-04", "2027-03-15", "2027-03-18", "2027-03-29"]);
    assert.deepEqual(Time.occurrences(weekly, new Date("2027-03-16"), new Date("2027-12-31")).map((o) => o.index), [2, 3], "rotation position must not depend on when we look");
  });

  await check("staff cannot approve; the owner's approval carries out the chosen time", async () => {
    const at = inHours(48);
    const id = await S.savePost(draft({ mode: "at", at }), staff, "review");
    assert.equal((await item(id)).status, "review");
    await assert.rejects(S.approvePost(id, staff), /Only the owner/);
    assert.equal((await rows(id)).length, 0);
    await S.approvePost(id, owner);
    const [p] = await rows(id);
    assert.equal(p.status, "scheduled"); assert.equal(+p.scheduledAt, +at);
    await assert.rejects(S.savePost(draft({ media: ["http://insecure.example.com/a.jpg"] }), owner, "draft"), /https/);
    const claim = await S.savePost(draft({ body: "CE marked scissors" }), owner, "draft");
    await assert.rejects(S.approvePost(claim, owner), /Unverified claim/);
  });

  await check("approval refuses words that changed after the approver saw them", async () => {
    const id = await S.savePost(draft(), staff, "review");
    const seen = Social.versionOf(await item(id));
    await S.savePost(draft({ id, body: "Swapped words" }), staff, "review");
    await assert.rejects(S.approvePost(id, owner, seen), /changed after you opened it/);
    await S.approvePost(id, owner, Social.versionOf(await item(id)));
    assert.equal((await item(id)).status, "approved");
  });

  await check("editing an approved post withdraws approval and clears unsent times", async () => {
    const id = await approved();
    await S.schedulePost(id, [fb.id], inHours(24), owner);
    await S.savePost(draft({ id }), owner, "draft"); // unchanged
    assert.equal((await rows(id)).length, 1, "saving without changes keeps the schedule");
    await S.savePost(draft({ id, body: "New words" }), owner, "draft");
    assert.equal((await rows(id)).length, 0);
    assert.equal((await item(id)).approvedAt, null);
    await assert.rejects(S.schedulePost(id, [fb.id], "now", owner), /Approve/);
  });

  await check("a rate limit is retried later and then succeeds", async () => {
    const id = await approved();
    await S.schedulePost(id, [fb.id], inHours(1), owner);
    const [p] = await rows(id); await due(p.id);
    platform((u) => (posting(u) ? Response.json({ error: { message: "Too many calls", code: 4 } }, { status: 400 }) : undefined));
    await Social.publishDuePosts();
    let [now] = await rows(id);
    assert.equal(now.status, "scheduled"); assert.equal(now.attempts, 1); assert.ok(now.nextAttemptAt! > new Date());
    const before = graph().length; await Social.publishDuePosts(); assert.equal(graph().length, before, "retried too early");
    platform(null);
    await d.db.update(d.socialPosts).set({ nextAttemptAt: new Date(Date.now() - 1000) }).where(eq(d.socialPosts.id, p.id));
    await Social.publishDuePosts();
    [now] = await rows(id);
    assert.equal(now.status, "published"); assert.equal(now.attempts, 2); assert.ok(now.externalUrl);
    await assert.rejects(S.savePost(draft({ id, body: "changed" }), owner, "draft"), /published/);
  });

  await check("retries stop at the limit and the owner is told", async () => {
    await Settings.saveSocialSettings({ maxAttempts: 2 });
    const id = await approved();
    await S.schedulePost(id, [fb.id], inHours(1), owner);
    const [p] = await rows(id);
    platform((u) => (posting(u) ? new Response("slow down", { status: 429 }) : undefined));
    const notices = () => sent.filter((s) => s.url.includes("telegram") && s.body.text.includes("failed")).length, before = notices();
    for (let i = 0; i < 2; i++) { await due(p.id); await Social.publishDuePosts(); }
    platform(null);
    const [now] = await rows(id);
    assert.equal(now.status, "failed"); assert.equal(now.attempts, 2); assert.equal(notices(), before + 1);
    await Settings.saveSocialSettings({ maxAttempts: 5 });
  });

  await check("an unclear failure is never retried, so nothing is posted twice", async () => {
    const id = await approved();
    await S.schedulePost(id, [fb.id], inHours(1), owner);
    const [p] = await rows(id); await due(p.id);
    platform((u) => (posting(u) ? new Response("gateway error", { status: 502 }) : undefined));
    await Social.publishDuePosts();
    platform(null);
    const [now] = await rows(id);
    assert.equal(now.status, "failed"); assert.match(now.error!, /may already be live/);
  });

  await check("an expired token holds the post until the account is reconnected", async () => {
    const id = await approved();
    await S.schedulePost(id, [fb.id], inHours(1), owner);
    const [p] = await rows(id); await due(p.id);
    platform((u) => (posting(u) ? Response.json({ error: { code: 190, message: "expired" } }, { status: 400 }) : undefined));
    await Social.publishDuePosts();
    platform(null);
    assert.equal((await rows(id))[0].status, "scheduled");
    assert.equal((await d.db.select().from(d.socialAccounts).where(eq(d.socialAccounts.id, fb.id)))[0].status, "reconnect");
    const before = graph().length; await Social.publishDuePosts(); assert.equal(graph().length, before, "sent to a broken account");
    platform((u) => (u.includes("fields=name,category") ? Response.json({ name: "Leather page", category: "Company" }) : tokenRead(u) ? Response.json({ access_token: "page-token" }) : undefined));
    await Social.checkAccount(fb.id); // the platform accepts the token again
    platform(null);
    await Social.publishDuePosts();
    assert.equal((await rows(id))[0].status, "published");
  });

  await check("a personal profile is not accepted as a Facebook Page", async () => {
    platform((u) => (u.includes("fields=name,category") ? Response.json({ error: { code: 100, message: "(#100) Tried accessing nonexisting field (category) on node type (User)" } }, { status: 400 }) : undefined));
    const profile = await Social.checkAccount(fb.id);
    platform((u) => (u.includes("fields=name,category") ? Response.json({ name: "Someone" }) : undefined));
    const nameless = await Social.checkAccount(fb.id);
    const answers = (own: object, me: object, permissions?: object) => platform((u) => (u.includes("fields=name,category") ? Response.json({ name: "Leather page", category: "Company" })
      : tokenRead(u) ? Response.json(own) : u.includes("/me?fields=id") ? Response.json(me) : u.includes("/me/permissions") && permissions ? Response.json(permissions) : undefined));
    answers({ access_token: "page-token" }, { id: "9" }, { data: [{ permission: "pages_manage_posts", status: "granted" }] });
    const page = await Social.checkAccount(fb.id);
    // A person who may read the Page but not post to it, and one who never allowed posting.
    answers({ id: "555" }, { id: "9" });
    const reader = await Social.checkAccount(fb.id);
    answers({ access_token: "page-token" }, { id: "9" }, { data: [{ permission: "pages_manage_posts", status: "declined" }] });
    const declined = await Social.checkAccount(fb.id);
    // The Page's own token is accepted even when Facebook hands out no second one.
    answers({ id: "555" }, { id: "555" });
    const itself = await Social.checkAccount(fb.id);
    platform(null);
    for (const r of [profile, nameless]) { assert.equal(r.ok, false); assert.match(r.message, /not a Facebook Page/); }
    for (const r of [page, itself]) assert.deepEqual(r, { ok: true, message: "Connected to the Page Leather page. It can post." });
    assert.equal(reader.ok, false); assert.match(reader.message, /cannot post/);
    assert.equal(declined.ok, false); assert.match(declined.message, /pages_manage_posts/);
  });

  await check("a person's saved token is exchanged for the Page token before posting", async () => {
    const id = await approved();
    platform((u) => (tokenRead(u) ? Response.json({ access_token: "page-token" }) : undefined));
    const before = graph().length;
    await S.schedulePost(id, [fb.id], "now", owner);
    assert.equal(graph()[before].body.access_token, "page-token");
    assert.equal((await rows(id))[0].status, "published");
    // Facebook's confusing refusal is put into words a person can act on.
    const refused = await approved({ body: "Second post for the Page." });
    platform((u) => (posting(u) ? Response.json({ error: { code: 200, message: "(#200) The permission(s) publish_actions are not available." } }, { status: 403 }) : undefined));
    await S.schedulePost(refused, [fb.id], "now", owner);
    platform(null);
    const [p] = await rows(refused);
    assert.equal(p.status, "failed"); assert.match(p.error!, /cannot post to this Page/);
    await S.cancelDelivery(p.id, owner);
  });

  await check("paused publishing sends nothing; very late posts are not sent", async () => {
    const id = await approved();
    await S.schedulePost(id, [fb.id], inHours(1), owner);
    const [p] = await rows(id); await due(p.id);
    await Settings.saveSocialSettings({ paused: true });
    const before = graph().length;
    assert.equal(await Social.publishDuePosts(), 0);
    await assert.rejects(S.sendDeliveryNow(p.id, owner), /paused/);
    await Settings.saveSocialSettings({ paused: false });
    await d.db.update(d.socialPosts).set({ scheduledAt: inHours(-30) }).where(eq(d.socialPosts.id, p.id));
    await Social.publishDuePosts();
    assert.equal(graph().length, before);
    assert.match((await rows(id))[0].error!, /Not sent/);
    await S.sendDeliveryNow(p.id, owner);
    assert.equal((await rows(id))[0].status, "published");
  });

  await check("two runners at once publish a post only once", async () => {
    const id = await approved();
    await S.schedulePost(id, [fb.id], inHours(1), owner);
    await due((await rows(id))[0].id);
    const before = graph().length;
    await Promise.all([Social.publishDuePosts(), Social.publishDuePosts(), Social.publishDuePosts()]);
    assert.equal(graph().length, before + 1);
  });

  await check("the queue gives each post its own posting time", async () => {
    const a = await approved(), b = await approved();
    await assert.rejects(S.queuePost(a, [fb.id], owner), /posting times/);
    await d.db.insert(d.socialSlots).values([0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ businessId: leather, weekday, time: "11:15" })));
    await Promise.all([S.queuePost(a, [fb.id], owner), S.queuePost(b, [fb.id], owner)]);
    const [x] = await rows(a), [y] = await rows(b);
    assert.notEqual(+x.scheduledAt, +y.scheduledAt);
    for (const t of [x, y]) { assert.equal(Time.pkClock(t.scheduledAt), "11:15"); assert.ok(t.scheduledAt > new Date()); }
    await S.cancelDelivery(x.id, owner);
    assert.equal((await rows(a)).length, 0); assert.equal((await item(a)).status, "approved");
  });

  await check("repeating schedules take turns, never duplicate, and respect skip, pause and edits", async () => {
    const a = await approved({ body: "Wallet week" }), b = await approved({ body: "Belt week" });
    const rule = await S.createRepeat({ name: "Daily", contentIds: [a, b], accountIds: [fb.id], frequency: "daily", interval: 1, weekdays: [], monthDay: null, time: "23:59", startDate: Time.pkDay(inHours(24)), endDate: null }, owner);
    const all = () => d.db.select().from(d.socialPosts).where(eq(d.socialPosts.recurringId, rule)).orderBy(asc(d.socialPosts.slotAt));
    const made = await all();
    assert.ok(made.length >= 33 && made.length <= 35, `${made.length} occurrences`);
    assert.deepEqual(made.slice(0, 4).map((p) => p.contentItemId), [a, b, a, b]);
    await S.generateRepeats(); assert.equal((await all()).length, made.length);
    await S.cancelDelivery(made[0].id, owner);
    await S.generateRepeats();
    assert.equal((await all())[0].status, "cancelled"); assert.equal((await all()).length, made.length);
    await due((await all())[1].id); await Social.publishDuePosts();
    assert.equal((await all()).find((p) => p.id === made[1].id)!.status, "published");
    await S.savePost(draft({ id: a, body: "Wallet week, new" }), owner, "draft");
    await S.generateRepeats();
    assert.ok((await all()).every((p) => p.contentItemId !== a || p.status !== "scheduled"), "an unapproved edit stayed scheduled");
    await S.approvePost(a, owner);
    assert.ok((await all()).some((p) => p.contentItemId === a && p.status === "scheduled"));
    await assert.rejects(S.deletePost(a, owner), /Published|repeating/);
    await S.setRepeatStatus(rule, "paused", owner);
    assert.ok((await all()).every((p) => p.status !== "scheduled"));
    await S.setRepeatStatus(rule, "active", owner);
    assert.ok((await all()).some((p) => p.status === "scheduled"));
    await S.deleteRepeat(rule, owner);
    const left = await d.db.select().from(d.socialPosts).where(eq(d.socialPosts.contentItemId, b));
    assert.deepEqual(left.map((p) => p.status), ["published"], "history is kept");
  });

  const picture = await Media.saveMedia(leather, "wallet.jpg", jpeg, null);
  const second = await Media.saveMedia(leather, "belt.jpg", jpeg, null);

  await check("local pictures are uploaded to Facebook; Instagram waits for a public address", async () => {
    await assert.rejects(Media.saveMedia(leather, "x.png", Buffer.from("PNG"), null), /JPEG/);
    const ig = await account("Leather insta", "instagram");
    const id = await approved({ media: [picture.url, second.url], accounts: [fb.id, ig.id] });
    const before = graph().length;
    await S.schedulePost(id, [fb.id, ig.id], "now", owner);
    const calls = graph().slice(before);
    assert.equal(calls.filter((c) => c.url.endsWith("/555/photos")).length, 2);
    assert.ok(calls[0].body.source instanceof Blob); assert.equal(calls[0].body.published, "false");
    const feed = calls.find((c) => c.url.endsWith("/555/feed"))!;
    assert.ok(feed.body["attached_media[1]"].includes("media_fbid"));
    assert.ok(!feed.body.message.includes("localhost"), "a local link was posted");
    const status = Object.fromEntries((await rows(id)).map((p) => [p.socialAccountId, p.status]));
    assert.equal(status[fb.id], "published"); assert.equal(status[ig.id], "ready_to_copy");
    await assert.rejects(Media.removeMedia(picture.id), /uses this picture/);
  });

  await check("on a public site Instagram gets a carousel and links are tracked", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.musab-example.com";
    const ig = await account("Leather insta 2", "instagram");
    const id = await approved({ media: [picture.url, second.url], accounts: [ig.id, fb.id], variants: { instagram: "Instagram wording #leather" } });
    const before = graph().length;
    await S.schedulePost(id, [ig.id, fb.id], "now", owner);
    const calls = graph().slice(before);
    const containers = calls.filter((c) => c.url.endsWith("/555/media"));
    assert.equal(containers.length, 3);
    assert.ok(containers[0].body.image_url.startsWith("https://www.musab-example.com/api/media/"));
    assert.equal(containers[2].body.media_type, "CAROUSEL"); assert.equal(containers[2].body.caption, "Instagram wording #leather");
    assert.ok(calls.some((c) => c.url.endsWith("/media_publish")));
    assert.ok(calls.find((c) => c.url.endsWith("/555/feed"))!.body.message.includes(`utm_campaign=content-${id}`));
    assert.ok((await rows(id)).every((p) => p.status === "published"));
  });

  await check("a failure while preparing Instagram pictures is safe to retry", async () => {
    const [ig] = await d.db.select().from(d.socialAccounts).where(eq(d.socialAccounts.platform, "instagram"));
    const id = await approved({ media: [picture.url], accounts: [ig.id] });
    platform((u) => (u.endsWith("/555/media") ? new Response("down", { status: 500 }) : undefined));
    await S.schedulePost(id, [ig.id], "now", owner);
    platform(null);
    const [p] = await rows(id);
    assert.equal(p.status, "scheduled"); assert.ok(p.nextAttemptAt);
    await S.cancelDelivery(p.id, owner);
  });

  await check("LinkedIn uploads the picture, then publishes it", async () => {
    process.env.LINKEDIN_API_VERSION = "202611";
    const li = await account("Group LinkedIn", "linkedin");
    const id = await approved({ media: [picture.url], accounts: [li.id] });
    platform((u) => u.includes("initializeUpload") ? Response.json({ value: { uploadUrl: "https://upload.linkedin-example.com/1", image: "urn:li:image:1" } })
      : u.endsWith("/rest/posts") ? new Response(null, { status: 201, headers: { "x-restli-id": "urn:li:share:9" } }) : undefined);
    const before = sent.length;
    await S.schedulePost(id, [li.id], "now", owner);
    platform(null);
    const calls = sent.slice(before).filter((s) => s.url.includes("linkedin"));
    assert.equal(calls[1].body.bytes, jpeg.length);
    assert.equal(calls[2].body.content.media.id, "urn:li:image:1");
    const [p] = await rows(id);
    assert.equal(p.status, "published"); assert.equal(p.externalUrl, "https://www.linkedin.com/feed/update/urn:li:share:9");
    delete process.env.LINKEDIN_API_VERSION;
  });

  await check("CSV import is all or nothing and waits for approval", async () => {
    const day = Time.addDays(Time.pkDay(new Date()), 9), count = async () => (await d.db.select({ n: sql<number>`count(*)::int` }).from(d.contentItems))[0].n;
    const before = await count();
    await assert.rejects(S.importPosts(`business,platforms,date,time,text\nleather,facebook,${day},10:00,"Good row"\nleather,facebook,2001-01-01,10:00,Old`, owner), /Nothing was imported.*Row 3/);
    assert.equal(await count(), before);
    assert.equal(await S.importPosts(`business,platforms,date,time,text\nleather,facebook,${day},10:00,"Two lines,\nwith a ""quote"""\nleather,facebook,,,Queued one`, staff), 2);
    const added = await d.db.select().from(d.contentItems).where(and(eq(d.contentItems.status, "review"), eq(d.contentItems.createdBy, staff.email))).orderBy(asc(d.contentItems.id));
    assert.equal(added.at(-2)!.body, 'Two lines,\nwith a "quote"'); assert.equal(added.at(-2)!.plan!.mode, "at"); assert.equal(added.at(-1)!.plan!.mode, "queue");
  });

  await check("a new article gets one social draft that waits for approval", async () => {
    await Settings.saveSocialSettings({ autoDraftBlog: true, autoDraftSince: new Date(Date.now() - 60_000).toISOString() });
    await d.db.insert(d.contentItems).values({ businessId: leather, kind: "blog_post", slug: "leather-care", title: "Leather care", body: "How to look after leather.", status: "published", approvedAt: new Date(), publishedAt: new Date() });
    assert.equal(await S.draftFromArticles(), 1); assert.equal(await S.draftFromArticles(), 0);
    const [row] = await d.db.select().from(d.contentItems).where(sql`${d.contentItems.sourceKey} like 'blog:%'`);
    assert.equal(row.status, "review"); assert.ok(row.linkUrl!.endsWith("/leather/blog/leather-care"));
    await Settings.saveSocialSettings({ autoDraftBlog: false });
  });

  await check("results count engagement and the enquiries each post brought", async () => {
    const [post] = await d.db.select().from(d.socialPosts).where(and(eq(d.socialPosts.status, "published"), eq(d.socialPosts.socialAccountId, fb.id))).limit(1);
    await d.db.insert(d.postMetrics).values({ socialPostId: post.id, impressions: 900, likes: 40, comments: 2 });
    await createLead({ business: "leather", name: "From a post", email: "post@brand-example.com", details: "Saw your wallets", source: "facebook", utm: JSON.stringify({ utm_source: "facebook", utm_campaign: `content-${post.contentItemId}` }) });
    const r = await socialReport(30);
    const mine = r.posts.find((p) => p.id === post.id)!;
    assert.equal(mine.engagement, 42); assert.equal(mine.enquiries, 1); assert.ok(r.impressions >= 900); assert.ok(r.enquiries >= 1);
    await d.db.update(d.contentItems).set({ title: '=HYPERLINK("x")' }).where(eq(d.contentItems.id, post.contentItemId));
    assert.ok(resultsCsv(await postResults(30)).includes(`"'=HYPERLINK(""x"")"`), "a spreadsheet formula got through");
  });

  await check("Facebook and Instagram numbers are read from the platforms and kept", async () => {
    const page = await account("Numbers page"), ig = await account("Numbers photos", "instagram");
    const content = await approved({ accounts: [page.id] });
    const made = async (accountId: number, externalPostId: string) => (await d.db.insert(d.socialPosts)
      .values({ contentItemId: content, socialAccountId: accountId, scheduledAt: new Date(), publishedAt: new Date(), status: "published", externalPostId }).returning())[0];
    const post = await made(page.id, "555_9"), photo = await made(ig.id, "777");
    const kept = (id: number) => d.db.select().from(d.postMetrics).where(eq(d.postMetrics.socialPostId, id)).orderBy(asc(d.postMetrics.id));
    const insight = (values: Record<string, unknown>) => Response.json({ data: Object.entries(values).map(([name, value]) => ({ name, period: "lifetime", values: [{ value }] })) });
    let views = 120;
    platform((u) => u.includes("/555_9/insights")
      ? insight({ post_media_view: views, post_clicks: 7, post_reactions_by_type_total: { like: 4, love: 2 }, post_activity_by_action_type: { comment: 3 } }) : undefined);
    const before = sent.length;
    assert.deepEqual(await Social.collectMetrics([post.id]), { updated: 1, problem: "" });
    assert.ok(sent.slice(before).every((s) => !s.url.includes("likes.summary")), "reading the post itself needs permissions a posting token lacks");
    const [first] = await kept(post.id);
    assert.deepEqual([first.impressions, first.clicks, first.likes, first.comments, first.shares], [120, 7, 6, 3, 0]);
    await Social.collectMetrics([post.id]);
    assert.equal((await kept(post.id)).length, 1, "unchanged numbers must not add a row");
    views = 150;
    await Social.collectMetrics([post.id]);
    assert.equal((await kept(post.id)).at(-1)!.impressions, 150);

    // Instagram keeps likes and comments when views are refused, and a number typed in by hand survives.
    await d.db.insert(d.postMetrics).values({ socialPostId: photo.id, clicks: 5 });
    platform((u) => u.includes("/777/insights") ? Response.json({ error: { message: "(#10) No permission", code: 10 } }, { status: 400 })
      : u.includes("/777?") ? Response.json({ like_count: 8, comments_count: 1 }) : undefined);
    assert.equal((await Social.collectMetrics([photo.id])).updated, 1);
    const last = (await kept(photo.id)).at(-1)!;
    assert.deepEqual([last.impressions, last.clicks, last.likes, last.comments], [null, 5, 8, 1]);

    // A refusal says what is missing, and is logged once however often it repeats.
    platform((u) => u.includes("/insights") ? Response.json({ error: { message: "(#200) Requires read_insights", code: 200 } }, { status: 403 }) : undefined);
    const refused = await Social.collectMetrics([post.id]);
    await Social.collectMetrics([post.id]);
    platform(null);
    assert.equal(refused.updated, 0); assert.match(refused.problem, /read_insights/);
    const logged = await d.db.select().from(d.appLogs).where(and(eq(d.appLogs.source, "metrics"), sql`${d.appLogs.message} like ${`Post ${post.id}:%`}`));
    assert.equal(logged.length, 1);
    await d.db.delete(d.socialPosts).where(sql`${d.socialPosts.id} in (${post.id}, ${photo.id})`);
    await S.removeSocialAccount(page.id); await S.removeSocialAccount(ig.id);
  });

  await check("the Telegram bot is connected from the panel and its token is kept encrypted", async () => {
    const T = await import("../src/lib/telegram"), { getTelegram } = await import("../src/lib/settings");
    const token = `123456789:${"A".repeat(35)}`;
    let updates: object[] = [];
    platform((u) => u.endsWith("/getMe") ? Response.json({ ok: true, result: { username: "musab_alerts_bot" } })
      : u.endsWith("/getUpdates") ? Response.json({ ok: true, result: updates }) : undefined);
    const before = sent.length;
    await assert.rejects(T.connectBot("abc/../getMe"), /not a bot token/);
    assert.equal(sent.length, before, "a malformed token must never become part of an address");
    assert.equal(await T.connectBot(token), "musab_alerts_bot");
    assert.ok(!JSON.stringify(await getTelegram()).includes(token), "the token is stored in the open");
    assert.equal(await T.telegramConfigured(), false, "a bot without a chat cannot send");
    await assert.rejects(T.findChat(), /No message/);
    updates = [{ message: { chat: { id: 11, first_name: "Old" } } }, { my_chat_member: { chat: { id: -22, title: "Sales team" } } }];
    assert.equal(await T.findChat(), "Sales team");
    await T.sendTelegram("hello");
    const last = sent.at(-1)!;
    assert.ok(last.url.includes(`/bot${token}/sendMessage`)); assert.equal(last.body.chat_id, "-22");
    await T.disconnectBot();
    assert.equal((await T.telegramState())?.from, "server", "without a panel bot the server values are used");
    platform(() => { throw new DOMException("The operation was aborted due to timeout", "TimeoutError"); });
    await assert.rejects(T.connectBot(token), /could not reach Telegram/);
    assert.equal((await getTelegram()).token, "", "an unconfirmed token must not be saved");
    platform(null);
  });

  await check("one account per platform serves all three categories", async () => {
    const one = await account("Company page");
    for (const business of ["clothing", "leather", "surgical"] as const) {
      const id = await approved({ business, body: `Made to order: ${business}.`, accounts: [one.id] });
      await S.schedulePost(id, [one.id], inHours(3), owner);
      assert.deepEqual((await rows(id)).map((p) => p.socialAccountId), [one.id], business);
    }
    // One timetable: a time filed under one category serves a post from another.
    await d.db.delete(d.socialSlots);
    await d.db.insert(d.socialSlots).values({ businessId: await businessId("clothing"), weekday: new Date().getUTCDay(), time: "23:30" });
    const queued = await approved({ business: "surgical", body: "Scissors made to order.", accounts: [one.id] });
    assert.match(await S.queuePost(queued, [one.id], owner), /Added to the queue/);
    await S.removeSocialAccount(one.id);
  });

  await check("removing an account tidies its schedule and keeps published history", async () => {
    const spare = await account("Spare page");
    const id = await approved({ accounts: [spare.id] });
    await S.schedulePost(id, [spare.id], inHours(5), owner);
    assert.match(await S.removeSocialAccount(spare.id), /removed/);
    assert.equal((await item(id)).status, "approved");
    assert.match(await S.removeSocialAccount(fb.id), /disabled/);
    const left = await d.db.select().from(d.socialPosts).where(eq(d.socialPosts.socialAccountId, fb.id));
    assert.ok(left.length > 0 && left.every((p) => p.status === "published"));
  });

  await check("one tick of the scheduler records that it ran", async () => {
    const { runDueWork } = await import("../src/lib/jobs");
    const out = await runDueWork(new Date());
    assert.ok(!Object.values(out).some((v) => String(v).startsWith("error")), JSON.stringify(out));
    assert.ok(Date.now() - +(await Settings.lastBeat())! < 5000);
  });
}
