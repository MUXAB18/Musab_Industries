import { and, desc, eq } from "drizzle-orm";
import { db, leads, businesses } from "@/db";
import { currentUser } from "@/lib/auth";
import { STATUS_LABELS, type Status } from "@/lib/leads";
import { categoryName, pickCategory } from "@/lib/categories";
import { inCategory, inStage, leadFilters } from "@/lib/lead-query";
import { csv, csvFile } from "@/lib/csv";
import { pkDay } from "@/lib/social-time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first.", { status: 401 });
  const raw = Object.fromEntries(new URL(req.url).searchParams), q = { ...raw, business: pickCategory(raw.business) ?? undefined };
  const rows = await db.select({ lead: leads, slug: businesses.slug }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(...leadFilters(q), inCategory(q), inStage(q))).orderBy(desc(leads.createdAt)).limit(10_000);
  const head = ["received", "category", "stage", "company", "name", "email", "phone", "country", "website", "product_type", "quantity", "target_price", "source", "score", "message"];
  const body = csv(head, rows.map(({ lead: l, slug }) => [l.createdAt, categoryName(slug), STATUS_LABELS[l.status as Status] ?? l.status, l.company, l.contactName, l.email, l.phone, l.country, l.companyWebsite, l.productInterest, l.quantity, l.targetPrice, l.source, l.score, l.message]));
  return csvFile(`musab-leads-${q.business ? `${q.business}-` : ""}${pkDay(new Date())}.csv`, body);
}
