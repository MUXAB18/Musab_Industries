"use server";
import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { defaultScoring, getFacts, writeSetting } from "@/lib/settings";
import { findClaims, claimError } from "@/lib/claims";
import { getVerifiedClaims } from "@/lib/settings";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { connectBot, disconnectBot, findChat, sendTelegram } from "@/lib/telegram";
import { sendWeeklyReport } from "@/lib/report";
import { SLUGS, isSlug } from "@/config/businesses";
import { categoryName } from "@/lib/categories";
import { errText } from "@/lib/log";
import { done, num, str } from "./util";

const BACK = "/admin/settings";
/** Email, alerts and wording rules are set in the automation panel. */
const AUTO = "/automation/settings";

/** Minimum order, timing and price range of one category. */
export async function saveCategory(form: FormData) {
  await requireUser("owner");
  const slug = str(form, "business");
  if (!isSlug(slug)) done(BACK, "Unknown category.", true);
  const moq = num(form, "moq"), sampleDays = num(form, "sampleDays"), priceMin = num(form, "priceMin"), priceMax = num(form, "priceMax");
  if (!moq || moq < 1 || !sampleDays || sampleDays < 1) done(BACK, "Minimum order and sample days must be above zero.", true);
  if ((priceMin == null) !== (priceMax == null) || (priceMin != null && priceMax != null && priceMin > priceMax)) done(BACK, "Enter both price limits (lowest first), or leave both empty.", true);
  const next = { ...(await getFacts(slug)), moq, sampleDays, leadWeeks: str(form, "leadWeeks"), priceMin, priceMax };
  const claims = findClaims(next.leadWeeks, await getVerifiedClaims());
  if (claims.length) done(BACK, claimError(claims), true);
  await writeSetting(`business:${slug}`, next);
  revalidatePath("/", "layout");
  done(BACK, `${categoryName(slug)} saved.`);
}

/** One website, one set of contact details, shown in all three categories. */
export async function saveContact(form: FormData) {
  await requireUser("owner");
  const email = str(form, "email"), whatsapp = str(form, "whatsapp"), hours = str(form, "hours");
  if (!z.string().email().safeParse(email).success) done(BACK, "Enter a valid contact email.", true);
  const claims = findClaims(hours, await getVerifiedClaims());
  if (claims.length) done(BACK, claimError(claims), true);
  for (const slug of SLUGS) await writeSetting(`business:${slug}`, { ...(await getFacts(slug)), email, whatsapp, hours });
  revalidatePath("/", "layout");
  done(BACK, "Contact details saved for the whole website.");
}

export async function saveScoring(form: FormData) {
  await requireUser("owner");
  const next = { ...defaultScoring };
  for (const k of ["moqPoints", "businessEmailPoints", "websitePoints", "targetPricePoints", "priorityCountryPoints", "messagePoints", "messageMinLength", "hotThreshold"] as const) {
    const v = num(form, k);
    if (v == null || v < 0) done(BACK, "Scoring values must be zero or more.", true);
    next[k] = Math.round(v);
  }
  next.priorityCountries = str(form, "priorityCountries").split(",").map((s) => s.trim()).filter(Boolean);
  await writeSetting("scoring", next);
  done(BACK, "Scoring rules saved. They apply to new leads.");
}

export async function saveNotifications(form: FormData) {
  await requireUser("owner");
  await writeSetting("notifications", { reportEmail: str(form, "reportEmail"), telegramEnabled: !!form.get("telegramEnabled"), weeklyReport: !!form.get("weeklyReport") });
  done(AUTO, "Notification settings saved.");
}
export async function saveClaims(form: FormData) {
  await requireUser("owner");
  const list = str(form, "claims").split(",").map((s) => s.trim()).filter(Boolean);
  if (list.length && !form.get("held")) done(AUTO, "Tick the box to confirm you hold the certificates for these terms.", true);
  await writeSetting("verifiedClaims", { list });
  done(AUTO, "Verified claims saved.");
}
export async function connectTelegram(form: FormData) {
  await requireUser("owner");
  let name;
  try { name = await connectBot(str(form, "token")); } catch (e) { done(AUTO, errText(e), true); }
  done(AUTO, `Bot @${name} saved. Now send it a message, then press Find my chat.`);
}
export async function findTelegramChat() {
  await requireUser("owner");
  let name;
  try { name = await findChat(); } catch (e) { done(AUTO, errText(e), true); }
  done(AUTO, `Connected. A message was sent to ${name}.`);
}
export async function disconnectTelegram() {
  await requireUser("owner");
  await disconnectBot();
  done(AUTO, "Telegram disconnected.");
}
export async function testTelegram() {
  await requireUser("owner");
  let r;
  try { r = await sendTelegram("Test alert from the Musab Industries automation panel."); } catch (e) { done(AUTO, errText(e), true); }
  done(AUTO, r === "sent" ? "Test alert sent." : "Telegram is not configured.", r !== "sent");
}
export async function reportNow() {
  await requireUser("owner");
  let r;
  try { r = await sendWeeklyReport(); } catch (e) { done(AUTO, errText(e), true); }
  done(AUTO, r === "sent" ? "Report sent." : r === "logged" ? "Email is not configured, so the report was only written to the server log." : "Weekly report is off or has no recipient.", r !== "sent");
}

// The owner chose to allow any password. Only an empty one and a very long one are refused.
// Passwords are read exactly as typed (no trimming), the same way sign-in reads them.
const password = z.string().min(1, "Enter a password.").max(200);
export async function addUser(form: FormData) {
  await requireUser("owner");
  const email = str(form, "email").toLowerCase(), pw = password.safeParse(String(form.get("password") ?? "")), role = str(form, "role") === "owner" ? "owner" : "staff";
  if (!z.string().email().safeParse(email).success) done(BACK, "Enter a valid email.", true);
  if (!pw.success) done(BACK, pw.error.issues[0].message, true);
  const made = await db.insert(users).values({ email, passwordHash: hashPassword(pw.data), role }).onConflictDoNothing().returning();
  done(BACK, made.length ? "User added." : "That email already has an account.", !made.length);
}
export async function removeUser(form: FormData) {
  const me = await requireUser("owner");
  const id = Number(form.get("id"));
  if (id === me.id) done(BACK, "You cannot remove your own account.", true);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users).where(and(eq(users.role, "owner"), ne(users.id, id)));
  if (!n) done(BACK, "At least one owner must remain.", true);
  await db.delete(users).where(eq(users.id, id));
  done(BACK, "User removed.");
}
export async function changePassword(form: FormData) {
  const me = await requireUser("owner");
  const [u] = await db.select().from(users).where(eq(users.id, me.id));
  const pw = password.safeParse(String(form.get("next") ?? ""));
  if (!verifyPassword(String(form.get("current") ?? ""), u.passwordHash)) done(BACK, "Current password is wrong.", true);
  if (!pw.success) done(BACK, pw.error.issues[0].message, true);
  await db.update(users).set({ passwordHash: hashPassword(pw.data) }).where(eq(users.id, me.id));
  done("/admin/login", "Password changed.");
}
