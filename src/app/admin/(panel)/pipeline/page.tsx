import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, leads, businesses } from "@/db";
import { requireUser } from "@/lib/auth";
import { STATUSES, STATUS_LABELS } from "@/lib/leads";
import { categoryName, pickCategory } from "@/lib/categories";
import Board from "@/components/admin/Board";
import CategoryTabs from "@/components/admin/CategoryTabs";
import LeadViews from "@/components/admin/LeadViews";
import Icon from "@/components/admin/icons";
import { Flash, Title } from "@/components/admin/ui";

export default async function Pipeline({ searchParams }: { searchParams: Promise<{ business?: string; msg?: string; error?: string }> }) {
  await requireUser();
  const q = await searchParams, category = pickCategory(q.business);
  const only = category ? eq(businesses.slug, category) : sql`true`;
  const [rows, counts] = await Promise.all([
    db.select({ lead: leads, slug: businesses.slug }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).where(only).orderBy(desc(leads.score), desc(leads.createdAt)).limit(500),
    db.select({ slug: businesses.slug, n: sql<number>`count(*)::int` }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).groupBy(businesses.slug),
  ]);
  return (
    <>
      <Title actions={<div className="d-top"><LeadViews current="board" business={category} /><Link href={`/admin/leads/new${category ? `?business=${category}` : ""}`} className="a-btn"><Icon name="plus" size={18} />Add lead</Link></div>}>{category ? `${categoryName(category)} pipeline` : "Lead pipeline"}</Title>
      <Flash q={q} />
      <CategoryTabs path="/admin/pipeline" current={category} counts={Object.fromEntries(counts.map((c) => [c.slug, c.n]))} />
      <p className="a-muted">Drag a card to its next stage, or use its menu. Moving a lead to Won creates an order.</p>
      <Board columns={STATUSES.map((s) => ({ id: s, label: STATUS_LABELS[s] }))} cards={rows.map(({ lead, slug }) => ({ id: lead.id, status: lead.status, company: lead.company || lead.contactName || `Lead ${lead.id}`, detail: [category ? "" : categoryName(slug), lead.productInterest, lead.quantity ? `${lead.quantity.toLocaleString("en-GB")} pcs` : "", lead.country].filter(Boolean).join(" · "), score: lead.score, hot: lead.isHot }))} />
    </>
  );
}
