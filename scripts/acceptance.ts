// Runs the build guide's acceptance checklist against a throwaway database (<name>_test).
// Email and Telegram requests are intercepted, so nothing leaves this machine.
import "./env";
import assert from "node:assert/strict";
import { Client } from "pg";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { and, eq, sql } from "drizzle-orm";
import { socialChecks } from "./social-checks";
import { seoChecks } from "./seo-checks";

const url = new URL(process.env.DATABASE_URL!);
const testName = `${url.pathname.slice(1)}_test`;

const sent: { url: string; body: any }[] = [];
let failEmail = false;
// Social tests replace this to play the platforms' part, including their failures.
let platform: ((url: string, init: any) => Response | undefined) | null = null;
globalThis.fetch = (async (input: any, init?: any) => {
  const u = String(input);
  if (u.includes("api.resend.com") && failEmail) return new Response("temporary outage", { status: 500 });
  if (!/api\.resend\.com|api\.telegram\.org|graph\.facebook\.com|api\.linkedin\.com|upload\.linkedin-example\.com/.test(u)) throw new Error(`unexpected network call: ${u}`);
  const body = typeof init?.body === "string" ? JSON.parse(init.body) : init?.body instanceof Uint8Array ? { bytes: init.body.length } : Object.fromEntries(init?.body ?? []);
  sent.push({ url: u, body });
  return platform?.(u, init) ?? Response.json({ id: "test-id", post_id: "page_post" });
}) as typeof fetch;

let passed = 0, failed = 0;
async function check(name: string, fn: () => Promise<void>) {
  try { await fn(); passed++; console.log(`  PASS  ${name}`); }
  catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e instanceof Error ? e.message : e}`); }
}

(async () => {
  const admin = new Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  await admin.query(`drop database if exists "${testName}" with (force)`);
  await admin.query(`create database "${testName}"`);
  await admin.end();
  url.pathname = `/${testName}`;
  Object.assign(process.env, { DATABASE_URL: url.toString(), EMAIL_MODE: "send", RESEND_API_KEY: "test", FROM_EMAIL: "test@example.test", TELEGRAM_BOT_TOKEN: "test", TELEGRAM_CHAT_ID: "1" });

  const d = await import("../src/db");
  const L = await import("../src/lib/leads");
  const F = await import("../src/lib/followups");
  const S = await import("../src/lib/settings");
  const U = await import("../src/lib/unsubscribe");
  const Social = await import("../src/lib/social");
  const { runDueWork } = await import("../src/lib/jobs");
  const { findClaims } = await import("../src/lib/claims");
  const { encrypt, decrypt, hashPassword, verifyPassword } = await import("../src/lib/crypto");
  const { sourceFrom } = await import("../src/lib/scoring");
  const { quoteSchema } = await import("../src/lib/forms");
  const { businessFromHost, businessFromPath, to, SLUGS, businesses } = await import("../src/config/businesses");
  const { defaultTemplates } = await import("../src/lib/templates");
  await migrate(d.db, { migrationsFolder: "drizzle" });

  const form = (over: object = {}) => quoteSchema.parse({ business: "leather", name: "Anna Weber", company: "Weber GmbH", email: "anna@weber-example.de", country: "Germany", companyWebsite: "weber-example.de", category: "Wallets", quantity: 500, details: "Bifold wallets in full grain leather, blind embossed logo, individual gift boxes, delivery in spring. Please quote.", ...over });
  const jobs = (id: number) => d.db.select().from(d.followupJobs).where(eq(d.followupJobs.leadId, id));
  const lead = async (id: number) => (await d.db.select().from(d.leads).where(eq(d.leads.id, id)))[0];
  const mails = (to: string) => sent.filter((s) => s.url.includes("resend") && s.body.to?.[0] === to);
  let hot = 0;

  await check("quote creates a lead, a score, an auto reply and follow-up jobs", async () => {
    const l = await L.createLead(form()); hot = l.id;
    assert.equal(l.score, 30 + 15 + 10 + 10 + 0, "score");
    assert.equal(l.isHot, true);
    await F.processDueJobs(l.id);
    const j = await jobs(l.id);
    assert.deepEqual(j.map((x) => x.templateKey).sort(), ["auto_reply", "followup_1", "followup_14", "followup_3", "followup_7", "hot_alert"]);
    assert.equal(mails("anna@weber-example.de").length, 1);
    const days = j.filter((x) => x.templateKey.startsWith("followup")).map((x) => Math.round((+x.runAt - +l.createdAt) / 86_400_000)).sort((a, b) => a - b);
    assert.deepEqual(days, [1, 3, 7, 14]);
    const log = await d.db.select().from(d.interactions).where(eq(d.interactions.leadId, l.id));
    assert.ok(log.length >= 4, "every step is logged");
  });
  await check("hot lead alerts Telegram with company, country, quantity and admin link", async () => {
    const t = sent.find((s) => s.url.includes("telegram"));
    assert.ok(t, "no alert");
    for (const part of ["Weber GmbH", "Germany", "500", `/admin/leads/${hot}`]) assert.ok(t.body.text.includes(part), `alert lacks ${part}`);
  });
  await check("free email, small order scores low and is not hot", async () => {
    const l = await L.createLead(form({ email: "someone@gmail.com", quantity: 5, companyWebsite: "", country: "Brazil", details: "just a few wallets" }));
    assert.equal(l.score, 0); assert.equal(l.isHot, false); assert.equal(l.freeEmail, true);
  });
  await check("target price counts only when inside the configured range", async () => {
    await S.writeSetting("business:leather", { ...S.defaultFacts("leather"), priceMin: 5, priceMax: 12 });
    const a = await L.createLead(form({ email: "p1@brand-example.com", targetPrice: "8" }));
    const b = await L.createLead(form({ email: "p2@brand-example.com", targetPrice: "2" }));
    assert.equal(a.score - b.score, 15);
  });
  await check("never emails the same lead twice for the same template", async () => {
    const before = mails("anna@weber-example.de").length;
    await Promise.all([F.processDueJobs(hot), F.processDueJobs(hot)]);
    assert.equal(mails("anna@weber-example.de").length, before);
    await assert.rejects(d.db.insert(d.followupJobs).values({ leadId: hot, templateKey: "auto_reply", runAt: new Date() }));
  });
  await check("an edited template is used by the next email", async () => {
    const bId = await L.businessId("leather");
    await d.db.insert(d.emailTemplates).values({ businessId: bId, key: "followup_1", subject: "EDITED {{company}}", body: "New wording for {{contact_name}}" })
      .onConflictDoUpdate({ target: [d.emailTemplates.businessId, d.emailTemplates.key], set: { subject: "EDITED {{company}}", body: "New wording for {{contact_name}}" } });
    await d.db.update(d.followupJobs).set({ runAt: new Date() }).where(and(eq(d.followupJobs.leadId, hot), eq(d.followupJobs.templateKey, "followup_1")));
    await F.processDueJobs(hot);
    const m = mails("anna@weber-example.de").at(-1)!;
    assert.equal(m.body.subject, "EDITED Weber GmbH");
    assert.ok(m.body.text.includes("New wording for Anna Weber"));
    assert.ok(m.body.text.includes("/unsubscribe?lead="), "follow-up has an unsubscribe link");
    assert.ok(m.body.headers["List-Unsubscribe"]);
  });
  await check("replying cancels pending follow-ups", async () => {
    await L.sendReply(hot, "Re: wallets", "Thank you, here are our questions.");
    assert.ok((await jobs(hot)).filter((j) => ["followup_3", "followup_7", "followup_14"].includes(j.templateKey)).every((j) => j.status === "cancelled"));
    assert.equal((await lead(hot)).status, "contacted");
  });
  await check("changing status cancels follow-ups; won creates one order", async () => {
    const l = await L.createLead(form({ email: "c@brand-example.com", targetPrice: "10" }));
    await L.setStatus(l.id, "quote_sent");
    assert.ok((await jobs(l.id)).filter((j) => j.templateKey.startsWith("followup")).every((j) => j.status === "cancelled"));
    await L.setStatus(l.id, "won"); await L.setStatus(l.id, "won");
    const o = await d.db.select().from(d.orders).where(eq(d.orders.leadId, l.id));
    assert.equal(o.length, 1); assert.equal(Number(o[0].totalAmount), 5000);
  });
  await check("a lead typed in by hand emails nobody", async () => {
    const l = await L.createLead({ ...form({ email: "walkin@brand-example.com", quantity: 900 }), quiet: true, source: "exhibition" });
    assert.equal((await jobs(l.id)).length, 0);
    assert.equal(l.source, "exhibition");
  });
  await check("orders take items, stages, payments and history; a buyer can order twice", async () => {
    const O = await import("../src/lib/orders");
    const l = await L.createLead(form({ email: "repeat@brand-example.com", targetPrice: "8" }));
    await Promise.all([L.setStatus(l.id, "won"), L.setStatus(l.id, "won")]);
    const [first, ...extra] = await d.db.select().from(d.orders).where(eq(d.orders.leadId, l.id));
    assert.equal(extra.length, 0, "two people marking it won made two orders");
    assert.equal(first.businessId, l.businessId); assert.equal(first.email, "repeat@brand-example.com");
    assert.deepEqual(first.items, [{ name: "Wallets", quantity: 500, unitPrice: 8 }]);
    const details = {
      businessId: l.businessId, customerName: "Anna", company: "Weber", email: "repeat@brand-example.com", phone: null, country: "Germany",
      items: [{ name: "Belt", quantity: 3, unitPrice: 0.1 }, { name: "Wallet", quantity: 2, unitPrice: 5 }], amount: 999, currency: "USD",
      dueDate: "2027-01-15", courier: null, trackingNumber: null, shippingAddress: null, notes: null,
    };
    const second = await O.createOrder(details, { leadId: l.id, actor: "owner@example.test" });
    assert.equal(Number(second.totalAmount), 10.3, "priced items add up to the total");
    await assert.rejects(O.createOrder({ ...details, items: [details.items[0], { name: "No price", quantity: 1, unitPrice: null }] }), /unit price/);
    await assert.rejects(O.createOrder({ ...details, customerName: null, company: null }), /name or company/);
    await O.updateOrder(second.id, { ...details, courier: "DHL", trackingNumber: "JD0146" }, "owner@example.test");
    await O.moveOrder(second.id, "shipped", "Left Sialkot", "owner@example.test");
    await assert.rejects(O.moveOrder(second.id, "lost", "", "x"), /Unknown/);
    await Promise.all([O.recordPayment(second.id, 4, "advance", "x"), O.recordPayment(second.id, 6.3, "balance", "x")]);
    await assert.rejects(O.recordPayment(second.id, -50, "", "x"), /less than zero/);
    const now = await O.findOrder(second.id);
    assert.equal(Number(now.paidAmount), 10.3); assert.equal(now.status, "shipped"); assert.equal(now.trackingNumber, "JD0146");
    const history = await d.db.select().from(d.orderEvents).where(eq(d.orderEvents.orderId, second.id));
    assert.ok(history.some((h) => h.note.includes("tracking JD0146")) && history.some((h) => h.note.includes("Left Sialkot")));
    assert.equal(history.filter((h) => h.note.startsWith("Payment received")).length, 2);
    await assert.rejects(O.deleteOrder(second.id), /cancelled/);
    const spare = await O.createOrder(details, { status: "quoted" });
    await O.moveOrder(spare.id, "cancelled", "", "x"); await O.deleteOrder(spare.id);
    await assert.rejects(O.findOrder(spare.id), /no longer exists/);
  });
  await check("products managed in the admin panel replace the shipped list, and hidden ones leave the website", async () => {
    const C = await import("../src/lib/catalog");
    await S.writeSetting("business:leather", { ...(await S.getFacts("leather")), products: { "card-holder": { moq: 250, price: "USD 4 per piece" } } });
    const shipped = await C.getProducts("leather");
    assert.equal(shipped.length, businesses.leather.products.length);
    assert.equal(shipped.find((p) => p.id === "card-holder")!.moq, 250);
    const rows = await C.adminProducts("leather");
    assert.equal((await C.adminProducts("leather")).length, rows.length, "opening the page again added products twice");
    const card = rows.find((r) => r.key === "card-holder")!;
    assert.equal(card.moq, 250); assert.equal(card.price, "USD 4 per piece");
    await d.db.update(d.products).set({ visible: false }).where(eq(d.products.id, card.id));
    assert.ok(!(await C.getProducts("leather")).some((p) => p.id === "card-holder"));
    await d.db.delete(d.products).where(eq(d.products.businessId, card.businessId));
    assert.deepEqual(await C.getProducts("leather"), [], "deleted products came back");
    assert.equal((await C.getProducts("surgical")).length, businesses.surgical.products.length, "another category changed");
    const garments = await C.clothingGarments();
    assert.ok(garments.find((g) => g.id === "tee")!.colors?.length, "built-in colour preview lost");
  });
  await check("an inbound buyer reply cancels follow-ups", async () => {
    const l = await L.createLead(form({ email: "in@brand-example.com" }));
    await L.logInbound(l.id, "email", "Re", "Sounds good");
    assert.ok((await jobs(l.id)).filter((j) => j.templateKey.startsWith("followup")).every((j) => j.status === "cancelled"));
  });
  await check("unsubscribe stops follow-ups, also for later requests; bad tokens are refused", async () => {
    const l = await L.createLead(form({ email: "stop@brand-example.com" }));
    const link = new URL(U.unsubscribeUrl(l.id, "leather"));
    assert.equal(U.validToken(l.id, link.searchParams.get("t")!), true);
    assert.equal(U.validToken(l.id + 1, link.searchParams.get("t")!), false);
    await U.unsubscribe(l.id);
    assert.ok((await jobs(l.id)).filter((j) => j.templateKey.startsWith("followup")).every((j) => j.status === "cancelled"));
    const again = await L.createLead(form({ email: "stop@brand-example.com" }));
    assert.ok(!(await jobs(again.id)).some((j) => j.templateKey.startsWith("followup")));
  });
  await check("a failed send is retried later and then succeeds", async () => {
    const l = await L.createLead(form({ email: "retry@brand-example.com" }));
    failEmail = true; await F.processDueJobs(l.id); failEmail = false;
    let j = (await jobs(l.id)).find((x) => x.templateKey === "auto_reply")!;
    assert.equal(j.status, "pending"); assert.ok(j.runAt > new Date()); assert.ok(j.lastError?.includes("500"));
    await d.db.update(d.followupJobs).set({ runAt: new Date() }).where(eq(d.followupJobs.id, j.id));
    await F.processDueJobs(l.id);
    j = (await jobs(l.id)).find((x) => x.templateKey === "auto_reply")!;
    assert.equal(j.status, "sent");
  });
  await check("leads with no reply for 30 days become stale", async () => {
    const l = await L.createLead(form({ email: "old@brand-example.com" }));
    await d.db.execute(sql`update leads set created_at = now() - interval '31 days', updated_at = now() - interval '31 days' where id = ${l.id}`);
    await F.markStale();
    assert.equal((await lead(l.id)).status, "stale");
    assert.ok((await jobs(l.id)).every((j) => j.status !== "pending"));
  });
  await check("social enquiry without an email creates a lead and queues no email", async () => {
    const l = await L.createLead({ business: "clothing", name: "IG buyer", email: "", details: "Price for hoodies?", source: "instagram" });
    assert.equal(l.source, "instagram");
    assert.ok(!(await jobs(l.id)).some((j) => j.templateKey !== "hot_alert"));
  });
  await check("nothing publishes without approval; approved posts publish once", async () => {
    const bId = await L.businessId("clothing");
    const [item] = await d.db.insert(d.contentItems).values({ businessId: bId, kind: "social_post", platform: "facebook", title: "Post", body: "Hello" }).returning();
    const [acc] = await d.db.insert(d.socialAccounts).values({ businessId: bId, platform: "facebook", accountName: "Test page", externalId: "123", accessTokenEncrypted: encrypt("token") }).returning();
    await d.db.insert(d.socialPosts).values({ contentItemId: item.id, socialAccountId: acc.id, scheduledAt: new Date() });
    // The read that fetches the Page token is not a post.
    const graph = () => sent.filter((s) => s.url.includes("graph.facebook") && !s.url.includes("fields=access_token")).length;
    await Social.publishDuePosts();
    assert.equal(graph(), 0, "a draft was published");
    await d.db.update(d.contentItems).set({ status: "scheduled", approvedAt: new Date() }).where(eq(d.contentItems.id, item.id));
    await Social.publishDuePosts(); await Social.publishDuePosts();
    assert.equal(graph(), 1);
    const [p] = await d.db.select().from(d.socialPosts).where(eq(d.socialPosts.contentItemId, item.id));
    assert.equal(p.status, "published");
  });
  await check("accounts without API access fall back to ready-to-copy", async () => {
    const bId = await L.businessId("surgical");
    const [item] = await d.db.insert(d.contentItems).values({ businessId: bId, kind: "social_post", platform: "gbp", title: "Weekly", body: "Update", status: "approved", approvedAt: new Date() }).returning();
    const [acc] = await d.db.insert(d.socialAccounts).values({ businessId: bId, platform: "gbp", accountName: "Profile" }).returning();
    await d.db.insert(d.socialPosts).values({ contentItemId: item.id, socialAccountId: acc.id, scheduledAt: new Date() });
    await Social.publishDuePosts();
    assert.equal((await d.db.select().from(d.socialPosts).where(eq(d.socialPosts.contentItemId, item.id)))[0].status, "ready_to_copy");
  });
  await check("tokens and passwords are protected", async () => {
    const e = encrypt("secret-token"); assert.ok(!e.includes("secret")); assert.equal(decrypt(e), "secret-token");
    const h = hashPassword("a long password"); assert.ok(verifyPassword("a long password", h)); assert.ok(!verifyPassword("wrong", h));
  });
  await check("scheduler runs cleanly and daily tasks run once", async () => {
    const at = new Date("2026-11-30T05:00:00Z"); // a Monday
    const a = await runDueWork(at), b = await runDueWork(at);
    assert.ok(!Object.values(a).some((v) => String(v).startsWith("error")), JSON.stringify(a));
    assert.equal(b["weekly-report"], "already ran"); assert.equal(b.stale, "already ran");
  });
  await check("lead source detection and host routing", async () => {
    assert.equal(sourceFrom({}, "https://www.google.com/"), "seo");
    assert.equal(sourceFrom({ utm_source: "linkedin" }, ""), "linkedin");
    assert.equal(sourceFrom({ utm_source: "gbp" }, ""), "gbp");
    assert.equal(sourceFrom({}, ""), "direct");
    assert.equal(businessFromHost("localhost:3000"), null);
    assert.equal(businessFromPath("localhost:3000", "/leather/products"), "leather");
    assert.equal(businessFromPath("localhost:3000", "/"), null);
    assert.equal(to("surgical"), "/surgical");
    assert.equal(to("leather", "/products"), "/leather/products");
    assert.equal(to("clothing", "/#quote"), "/clothing#quote");
  });
  await check("no unverified claims in site copy or default emails", async () => {
    const { posts } = await import("../src/content/posts");
    const { fabrics, decorations, faqs, lines, steps } = await import("../src/config/site");
    const copy = JSON.stringify([SLUGS.map((s) => [businesses[s], defaultTemplates(s)]), posts, fabrics, decorations, lines, steps, faqs({ minOrder: 1, sampleDays: 1, leadWeeks: "1" })]);
    assert.deepEqual(findClaims(copy), []);
    assert.ok(findClaims("CE marked scissors, ISO 13485 certified").length >= 2);
    assert.deepEqual(findClaims("ISO 9001", ["ISO"]), []);
  });

  await socialChecks(check, sent, (h) => { platform = h; });
  await seoChecks(check);

  console.log(`\n${passed} passed, ${failed} failed`);
  await d.closeDb();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
