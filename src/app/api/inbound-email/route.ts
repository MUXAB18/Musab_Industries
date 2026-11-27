// Point your mail provider's inbound webhook (or an n8n / Zapier step) here when a buyer replies.
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, leads } from "@/db";
import { authorized, unauthorized } from "@/lib/api";
import { logInbound } from "@/lib/leads";

export const runtime = "nodejs";
const schema = z.object({ from: z.string().max(300), subject: z.string().max(500).default("(no subject)"), text: z.string().max(100_000).default("") });

export async function POST(req: Request) {
  if (!authorized(req, process.env.WEBHOOK_SECRET)) return unauthorized();
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ ok: false, error: "Expected { from, subject, text }" }, { status: 422 });
  const email = (p.data.from.match(/<([^>]+)>/)?.[1] ?? p.data.from).trim().toLowerCase();
  const matches = await db.select({ id: leads.id }).from(leads).where(eq(leads.email, email)).orderBy(desc(leads.createdAt));
  if (!matches.length) return Response.json({ ok: true, matched: 0 });
  await logInbound(matches[0].id, "email", p.data.subject, p.data.text.slice(0, 8000));
  // Any older lead from the same person stops receiving follow-ups too.
  const { cancelFollowups } = await import("@/lib/leads");
  for (const m of matches.slice(1)) await cancelFollowups(m.id, "buyer replied");
  return Response.json({ ok: true, matched: matches.length });
}
