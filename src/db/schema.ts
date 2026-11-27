import { pgTable, serial, text, integer, numeric, boolean, timestamp, jsonb, date, unique, index, primaryKey } from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true });
const created = () => ts("created_at").defaultNow().notNull();

export const businesses = pgTable("businesses", {
  id: serial("id").primaryKey(),
  slug: text("slug").unique().notNull(), // leather | surgical | clothing
  name: text("name").notNull(),
  domain: text("domain"),
  createdAt: created(),
});

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  company: text("company"),
  contactName: text("contact_name"),
  email: text("email").notNull(), // empty for social enquiries without an address
  phone: text("phone"),
  country: text("country"),
  companyWebsite: text("company_website"),
  productInterest: text("product_interest"),
  quantity: integer("quantity"),
  targetPrice: numeric("target_price"),
  message: text("message"),
  source: text("source").default("direct").notNull(), // seo | linkedin | facebook | instagram | gbp | direct
  utm: jsonb("utm").$type<Record<string, string>>(),
  files: jsonb("files").$type<{ dir: string; names: string[] }>(),
  score: integer("score").default(0).notNull(),
  scoreReasons: jsonb("score_reasons").$type<string[]>(),
  isHot: boolean("is_hot").default(false).notNull(),
  freeEmail: boolean("free_email").default(false).notNull(),
  status: text("status").default("new").notNull(),
  unsubscribedAt: ts("unsubscribed_at"),
  createdAt: created(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
}, (t) => [index("leads_status_idx").on(t.status), index("leads_email_idx").on(t.email)]);

export const interactions = pgTable("interactions", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id, { onDelete: "cascade" }).notNull(),
  channel: text("channel").notNull(), // email | whatsapp | call | note | system | social
  direction: text("direction").notNull(), // in | out | internal
  subject: text("subject"),
  body: text("body"),
  nextFollowUp: ts("next_follow_up"),
  createdAt: created(),
}, (t) => [index("interactions_lead_idx").on(t.leadId)]);

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id).unique(),
  totalAmount: numeric("total_amount"),
  currency: text("currency").default("USD").notNull(),
  status: text("status").default("quoted").notNull(), // quoted | confirmed | in_production | shipped | delivered
  createdAt: created(),
});

export const emailTemplates = pgTable("email_templates", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  key: text("key").notNull(), // auto_reply | followup_1 | followup_3 | followup_7 | followup_14
  subject: text("subject").notNull(),
  body: text("body").notNull(),
}, (t) => [unique().on(t.businessId, t.key)]);

export const followupJobs = pgTable("followup_jobs", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id, { onDelete: "cascade" }).notNull(),
  templateKey: text("template_key").notNull(), // email template key, or hot_alert
  runAt: ts("run_at").notNull(),
  status: text("status").default("pending").notNull(), // pending | processing | sent | logged | cancelled | failed
  attempts: integer("attempts").default(0).notNull(),
  lastError: text("last_error"),
  lockedAt: ts("locked_at"),
  sentAt: ts("sent_at"),
}, (t) => [unique().on(t.leadId, t.templateKey), index("followup_due_idx").on(t.status, t.runAt)]);

export const socialAccounts = pgTable("social_accounts", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  platform: text("platform").notNull(), // facebook | instagram | linkedin | gbp
  accountName: text("account_name").notNull(),
  externalId: text("external_id"),
  accessTokenEncrypted: text("access_token_encrypted"),
  expiresAt: ts("expires_at"),
  status: text("status").default("active").notNull(), // active | reconnect | disabled
  createdAt: created(),
});

export const contentItems = pgTable("content_items", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  kind: text("kind").notNull(), // social_post | blog_post | product_page
  platform: text("platform"),
  slug: text("slug"), // blog slug, or product id for product_page
  title: text("title").notNull(),
  excerpt: text("excerpt"),
  body: text("body").notNull(),
  mediaUrl: text("media_url"),
  status: text("status").default("draft").notNull(), // draft | approved | scheduled | published | rejected
  aiGenerated: boolean("ai_generated").default(true).notNull(),
  scheduledAt: ts("scheduled_at"),
  approvedAt: ts("approved_at"),
  publishedAt: ts("published_at"),
  createdAt: created(),
});

export const socialPosts = pgTable("social_posts", {
  id: serial("id").primaryKey(),
  contentItemId: integer("content_item_id").references(() => contentItems.id, { onDelete: "cascade" }).notNull(),
  socialAccountId: integer("social_account_id").references(() => socialAccounts.id, { onDelete: "cascade" }).notNull(),
  scheduledAt: ts("scheduled_at").notNull(),
  publishedAt: ts("published_at"),
  externalPostId: text("external_post_id"),
  status: text("status").default("scheduled").notNull(), // scheduled | publishing | ready_to_copy | published | failed
  error: text("error"),
  lockedAt: ts("locked_at"),
}, (t) => [unique().on(t.contentItemId, t.socialAccountId)]);

export const postMetrics = pgTable("post_metrics", {
  id: serial("id").primaryKey(),
  socialPostId: integer("social_post_id").references(() => socialPosts.id, { onDelete: "cascade" }).notNull(),
  capturedAt: ts("captured_at").defaultNow().notNull(),
  impressions: integer("impressions"),
  clicks: integer("clicks"),
  likes: integer("likes"),
  comments: integer("comments"),
  shares: integer("shares"),
});

export const seoKeywords = pgTable("seo_keywords", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  keyword: text("keyword").notNull(),
  targetUrl: text("target_url"),
  createdAt: created(),
}, (t) => [unique().on(t.businessId, t.keyword)]);

export const seoRankings = pgTable("seo_rankings", {
  id: serial("id").primaryKey(),
  keywordId: integer("keyword_id").references(() => seoKeywords.id, { onDelete: "cascade" }).notNull(),
  date: date("date").notNull(),
  position: numeric("position"),
  clicks: integer("clicks"),
  impressions: integer("impressions"),
  ctr: numeric("ctr"),
}, (t) => [unique().on(t.keywordId, t.date)]);

/** Search Console totals per page and per query, per day. */
export const seoSearchData = pgTable("seo_search_data", {
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  date: date("date").notNull(),
  dimension: text("dimension").notNull(), // page | query
  value: text("value").notNull(),
  clicks: integer("clicks").default(0).notNull(),
  impressions: integer("impressions").default(0).notNull(),
  position: numeric("position"),
}, (t) => [primaryKey({ columns: [t.businessId, t.date, t.dimension, t.value] })]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").default("owner").notNull(), // owner | staff
  createdAt: created(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

export const appLogs = pgTable("app_logs", {
  id: serial("id").primaryKey(),
  level: text("level").notNull(),
  source: text("source").notNull(),
  message: text("message").notNull(),
  createdAt: created(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: ts("window_start").notNull(),
  count: integer("count").notNull(),
});

/** One row per scheduled task per period, so daily and weekly jobs run once. */
export const jobRuns = pgTable("job_runs", {
  name: text("name").notNull(),
  period: text("period").notNull(),
  ranAt: ts("ran_at").defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.name, t.period] })]);
