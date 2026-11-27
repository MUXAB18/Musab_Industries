// Messages, comments and link clicks from social tools create or update a lead.
import { and, desc, eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { db, leads } from "@/db";
import { authorized, unauthorized } from "@/lib/api";
import { businessId, createLead, logInbound } from "@/lib/leads";
import { processDueJobs } from "@/lib/followups";

export const runtime = "nodejs";
const schema = z.object({
  business: z.enum(["clothing", "leather", "surgical"]),
  platform: z.enum(["facebook", "instagram", "linkedin", "gbp"]),
  name: z.string().trim().min(1).max(100),
  message: z.string().trim().min(1).max(4000),
  email: z.string().trim().toLowerCase().email().max(160).optional(),
  company: z.string().trim().max(140).optional(),
  campaign: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  if (!authorized(req, process.env.WEBHOOK_SECRET)) return unauthorized();
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ ok: false, error: p.error.flatten().fieldErrors }, { status: 422 });
  const d = p.data, bId = await businessId(d.business);
  const match = d.email ? eq(leads.email, d.email) : and(eq(leads.contactName, d.name), eq(leads.source, d.platform), eq(leads.email, ""));
  const [existing] = await db.select({ id: leads.id }).from(leads).where(and(eq(leads.businessId, bId), match)).orderBy(desc(leads.createdAt)).limit(1);
  if (existing) {
    await logInbound(existing.id, "social", `Message from ${d.platform}`, d.message);
    return Response.json({ ok: true, leadId: existing.id, created: false });
  }
  const utm: Record<string, string> = { utm_source: d.platform, utm_medium: "social", ...(d.campaign ? { utm_campaign: d.campaign } : {}) };
  const lead = await createLead({ business: d.business, name: d.name, email: d.email ?? "", company: d.company, details: d.message, source: d.platform, utm: JSON.stringify(utm), origin: `Enquiry from ${d.platform}` });
  after(() => processDueJobs(lead.id));
  return Response.json({ ok: true, leadId: lead.id, created: true }, { status: 201 });
}
