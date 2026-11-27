// Safe to run again: it only adds what is missing.
import "./env";
import { readFileSync, existsSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { db, closeDb, users, emailTemplates, settings, seoKeywords, leads, interactions } from "../src/db";
import { SLUGS, businesses } from "../src/config/businesses";
import { businessId } from "../src/lib/leads";
import { defaultFacts, defaultScoring } from "../src/lib/settings";
import { defaultTemplates, TEMPLATE_KEYS } from "../src/lib/templates";
import { scoreLead } from "../src/lib/scoring";
import { hashPassword } from "../src/lib/crypto";

(async () => {
  for (const slug of SLUGS) {
    const id = await businessId(slug);
    const t = defaultTemplates(slug);
    await db.insert(emailTemplates).values(TEMPLATE_KEYS.map((key) => ({ businessId: id, key, ...t[key] }))).onConflictDoNothing();
    await db.insert(settings).values({ key: `business:${slug}`, value: defaultFacts(slug) }).onConflictDoNothing();
    await db.insert(seoKeywords).values(businesses[slug].keywords.map((keyword) => ({ businessId: id, keyword }))).onConflictDoNothing();
  }
  await db.insert(settings).values({ key: "scoring", value: defaultScoring }).onConflictDoNothing();

  const [{ n }] = (await db.execute<{ n: number }>(sql`select count(*)::int n from users`)).rows;
  if (!n) {
    const email = (process.env.ADMIN_EMAIL || "owner@musab.local").toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!password) throw new Error("Set ADMIN_PASSWORD in .env.local, then run the seed again.");
    await db.insert(users).values({ email, passwordHash: hashPassword(password), role: "owner" });
    console.log(`Owner account created: ${email} (password = ADMIN_PASSWORD)`);
  }

  // Bring in requests saved by the old JSON inbox. No emails are queued for them.
  if (existsSync("data/quotes.json")) {
    const old = JSON.parse(readFileSync("data/quotes.json", "utf8")) as Array<Record<string, any>>;
    const bId = await businessId("clothing");
    let added = 0;
    for (const q of old) {
      const marker = `Imported from old inbox ${q.id}`;
      const [seen] = await db.select({ id: interactions.id }).from(interactions).where(eq(interactions.subject, marker));
      if (seen) continue;
      const email = String(q.email).toLowerCase();
      const s = scoreLead({ email, quantity: q.quantity, message: q.details }, defaultScoring, defaultFacts("clothing"));
      const [lead] = await db.insert(leads).values({
        businessId: bId, company: q.company, contactName: q.name, email, phone: q.phone || null, productInterest: q.category, quantity: q.quantity,
        message: q.details, source: "direct", files: q.files?.length ? { dir: q.id, names: q.files } : null, score: s.score, scoreReasons: s.reasons,
        isHot: s.isHot, freeEmail: s.freeEmail, status: q.status === "quoted" ? "quote_sent" : q.status === "closed" ? "lost" : q.status || "new", createdAt: new Date(q.createdAt),
      }).returning();
      await db.insert(interactions).values({ leadId: lead.id, channel: "system", direction: "internal", subject: marker });
      added++;
    }
    if (added) console.log(`Imported ${added} lead(s) from data/quotes.json`);
  }
  console.log("Seed complete.");
  await closeDb();
})().catch((e) => { console.error(e.message); process.exit(1); });
