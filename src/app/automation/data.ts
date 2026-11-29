// Queries shared by the automation pages.
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db, businesses, contentItems, socialAccounts, socialPosts, postMetrics } from "@/db";
import { requireUser } from "@/lib/auth";
import { isSlug, type Slug } from "@/config/businesses";
import { CATEGORIES, categoryName } from "@/lib/categories";

/** Call first on every automation page. */
export const gate = (path = "/automation") => requireUser(undefined, path);

export type Query = { msg?: string; error?: string; business?: string };
export const pickBusiness = (v: string | undefined): Slug | null => (v && isSlug(v) ? v : null);
export const businessName = categoryName;
export const businessOptions = CATEGORIES;

export const allAccounts = () =>
  db.select({
    id: socialAccounts.id, platform: socialAccounts.platform, name: socialAccounts.accountName, externalId: socialAccounts.externalId, status: socialAccounts.status,
    expiresAt: socialAccounts.expiresAt, lastError: socialAccounts.lastError, lastCheckedAt: socialAccounts.lastCheckedAt,
    hasToken: sql<boolean>`${socialAccounts.accessTokenEncrypted} is not null`,
  }).from(socialAccounts).orderBy(asc(socialAccounts.id));

export async function deliveries(where: SQL | undefined, opts: { newest?: boolean; limit?: number } = {}) {
  const rows = await db.select({
    post: socialPosts, item: contentItems, business: businesses.slug,
    account: {
      id: socialAccounts.id, platform: socialAccounts.platform, name: socialAccounts.accountName, status: socialAccounts.status,
      hasToken: sql<boolean>`${socialAccounts.accessTokenEncrypted} is not null`,
    },
  }).from(socialPosts)
    .innerJoin(contentItems, eq(contentItems.id, socialPosts.contentItemId))
    .innerJoin(socialAccounts, eq(socialAccounts.id, socialPosts.socialAccountId))
    .innerJoin(businesses, eq(businesses.id, contentItems.businessId))
    .where(where).orderBy((opts.newest ? desc : asc)(socialPosts.scheduledAt), asc(socialPosts.id)).limit(opts.limit ?? 100);
  const published = rows.filter((r) => r.post.status === "published").map((r) => r.post.id);
  const numbers = published.length ? await db.select().from(postMetrics).where(inArray(postMetrics.socialPostId, published)).orderBy(desc(postMetrics.capturedAt), desc(postMetrics.id)) : [];
  return rows.map((r) => ({ ...r, metrics: numbers.find((m) => m.socialPostId === r.post.id) ?? null }));
}
export type Delivery = Awaited<ReturnType<typeof deliveries>>[number];
export const ofBusiness = (slug: Slug | null) => (slug ? eq(businesses.slug, slug) : undefined);
export const withStatus = (...s: string[]) => inArray(socialPosts.status, s);
export { and };
