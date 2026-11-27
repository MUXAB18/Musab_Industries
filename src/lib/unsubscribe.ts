import { eq } from "drizzle-orm";
import { db, leads } from "@/db";
import { originUrl, type Slug } from "@/config/businesses";
import { safeEqual, sign } from "./crypto";
import { addNote, cancelFollowups } from "./leads";

const token = (leadId: number) => sign(`unsubscribe:${leadId}`);
export const unsubscribeUrl = (leadId: number, slug: Slug) => `${originUrl(slug)}/unsubscribe?lead=${leadId}&t=${token(leadId)}`;
export const validToken = (leadId: number, t: string) => Number.isInteger(leadId) && safeEqual(t, token(leadId));

/** Applies to every lead that shares the address. */
export async function unsubscribe(leadId: number) {
  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
  if (!lead) return;
  const all = await db.select({ id: leads.id }).from(leads).where(eq(leads.email, lead.email));
  for (const { id } of all) {
    await db.update(leads).set({ unsubscribedAt: new Date() }).where(eq(leads.id, id));
    await addNote(id, "email", "in", "Unsubscribed from follow-up emails");
    await cancelFollowups(id, "unsubscribed");
  }
}
