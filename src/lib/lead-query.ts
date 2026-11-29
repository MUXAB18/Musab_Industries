// The filters of the lead list, shared with its spreadsheet download.
import { eq, gte, ilike, or, sql, type SQL } from "drizzle-orm";
import { leads, businesses } from "@/db";

export type LeadQuery = { business?: string; country?: string; status?: string; score?: string; hot?: string; q?: string; page?: string; msg?: string; error?: string };
export const like = (v: string) => `%${v.replace(/[%_\\]/g, "\\$&")}%`;

/** Everything except category and stage, which the tabs count separately. */
export function leadFilters(q: LeadQuery) {
  const where: SQL[] = [];
  if (q.country) where.push(eq(leads.country, q.country));
  if (Number(q.score)) where.push(gte(leads.score, Number(q.score)));
  if (q.hot) where.push(eq(leads.isHot, true), sql`${leads.status} not in ('won','lost')`);
  if (q.q) { const v = like(q.q); where.push(or(ilike(leads.company, v), ilike(leads.contactName, v), ilike(leads.email, v), ilike(leads.phone, v))!); }
  return where;
}
export const inCategory = (q: LeadQuery) => (q.business ? eq(businesses.slug, q.business) : undefined);
export const inStage = (q: LeadQuery) => (q.status ? eq(leads.status, q.status) : undefined);
/** The current filters as an address, with some of them changed. */
export function queryString(q: Record<string, string | undefined>, change: Record<string, string | undefined> = {}) {
  const all: Record<string, string | undefined> = { ...q, msg: undefined, error: undefined, ...change };
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(all)) if (v) out.set(k, v);
  return out.toString();
}
