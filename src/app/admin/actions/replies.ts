"use server";
import { revalidatePath } from "next/cache";
import { db, emailTemplates } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { TEMPLATE_KEYS, defaultTemplates, render, type TemplateKey } from "@/lib/templates";
import { findClaims, claimError } from "@/lib/claims";
import { getFacts, getVerifiedClaims } from "@/lib/settings";
import { sendEmail } from "@/lib/email";
import { businesses, isSlug, originUrl } from "@/config/businesses";
import { errText } from "@/lib/log";
import { done, str } from "./util";

export async function saveTemplate(form: FormData) {
  const user = await requireUser();
  const slug = str(form, "business"), key = str(form, "key") as TemplateKey, intent = str(form, "intent");
  if (!isSlug(slug) || !TEMPLATE_KEYS.includes(key)) done("/automation/replies", "Unknown template.", true);
  const back = `/automation/replies?business=${slug}&key=${key}`;
  const t = intent === "reset" ? defaultTemplates(slug)[key] : { subject: str(form, "subject"), body: str(form, "body") };
  if (!t.subject || !t.body) done(back, "Subject and message are both required.", true);
  const claims = findClaims(`${t.subject}\n${t.body}`, await getVerifiedClaims());
  if (claims.length) done(back, claimError(claims), true);
  if (intent === "test") {
    const f = await getFacts(slug);
    const vars = { contact_name: "Alex Example", company: "Example Brand", product: businesses[slug].categories[0].label, quantity: "500", country: "Germany", business_name: businesses[slug].name, moq: String(f.moq), sample_days: String(f.sampleDays), unsubscribe_url: `${originUrl(slug)}/unsubscribe` };
    let result;
    try { result = await sendEmail({ to: user.email, subject: `[Test] ${render(t.subject, vars)}`, text: render(t.body, vars) }); }
    catch (e) { done(back, errText(e), true); }
    done(back, result === "sent" ? `Test sent to ${user.email}. Save to keep your changes.` : "Email is not configured, so nothing was sent.", result !== "sent");
  }
  const bId = await businessId(slug);
  await db.insert(emailTemplates).values({ businessId: bId, key, ...t }).onConflictDoUpdate({ target: [emailTemplates.businessId, emailTemplates.key], set: t });
  revalidatePath("/automation/replies");
  done(back, intent === "reset" ? "Original wording restored." : "Saved. The next email uses this wording.");
}
