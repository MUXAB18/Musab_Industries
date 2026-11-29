import { pgTable, serial, text, integer, numeric, boolean, timestamp, jsonb, date, unique, uniqueIndex, index, primaryKey, customType } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const ts = (name: string) => timestamp(name, { withTimezone: true });
const created = () => ts("created_at").defaultNow().notNull();
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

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
  leadId: integer("lead_id").references(() => leads.id), // empty for an order typed in without an enquiry; a buyer may order again
  businessId: integer("business_id").references(() => businesses.id), // the category: clothing, leather or surgical
  customerName: text("customer_name"),
  company: text("company"),
  email: text("email"),
  phone: text("phone"),
  country: text("country"),
  items: jsonb("items").$type<{ name: string; quantity: number; unitPrice: number | null }[]>(),
  totalAmount: numeric("total_amount"),
  paidAmount: numeric("paid_amount").default("0").notNull(),
  currency: text("currency").default("USD").notNull(),
  status: text("status").default("quoted").notNull(), // see ORDER_STATUSES in lib/order-status.ts
  dueDate: date("due_date"),
  courier: text("courier"),
  trackingNumber: text("tracking_number"),
  shippingAddress: text("shipping_address"),
  notes: text("notes"),
  createdAt: created(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
}, (t) => [index("orders_lead_idx").on(t.leadId), index("orders_status_idx").on(t.status)]);

/** The history of one order: stage changes, payments and notes. */
export const orderEvents = pgTable("order_events", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }).notNull(),
  status: text("status").notNull(), // the stage the order was in when this was written
  note: text("note").notNull(),
  actor: text("actor"),
  createdAt: created(),
}, (t) => [index("order_events_order_idx").on(t.orderId)]);

/** Website products. Until a category is first opened under Admin > Products, the website shows the list shipped with the code. */
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  key: text("key").notNull(), // the end of the product's web address
  group: text("group").notNull(), // product type, one of the category's groups
  name: text("name").notNull(),
  tagline: text("tagline").default("").notNull(),
  material: text("material").default("").notNull(),
  weight: text("weight"),
  options: text("options").default("").notNull(),
  finishes: jsonb("finishes").$type<string[]>().notNull(),
  image: text("image"),
  moq: integer("moq"),
  price: text("price"),
  visible: boolean("visible").default(true).notNull(),
  position: integer("position").default(0).notNull(),
  createdAt: created(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
}, (t) => [unique().on(t.businessId, t.key)]);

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
  shared: boolean("shared").default(false).notNull(), // one page used by all three businesses; businessId is then ignored
  accountName: text("account_name").notNull(),
  externalId: text("external_id"),
  accessTokenEncrypted: text("access_token_encrypted"),
  expiresAt: ts("expires_at"),
  status: text("status").default("active").notNull(), // active | reconnect | disabled
  lastCheckedAt: ts("last_checked_at"),
  lastError: text("last_error"),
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
  mediaUrl: text("media_url"), // single picture on older rows; social posts now use media
  // The next six columns are used by social posts only.
  media: jsonb("media").$type<string[]>(), // /api/media/... or https addresses, in posting order
  variants: jsonb("variants").$type<Record<string, string>>(), // platform -> text used instead of body
  addLink: boolean("add_link").default(true).notNull(),
  linkUrl: text("link_url"), // page to link to instead of the business quote form
  plan: jsonb("plan").$type<{ accounts: number[]; mode: "none" | "now" | "at" | "queue"; at?: string | null }>(), // applied on approval
  sourceKey: text("source_key").unique(), // stops an automation drafting the same thing twice
  createdBy: text("created_by"),
  approvedBy: text("approved_by"),
  reviewNote: text("review_note"),
  status: text("status").default("draft").notNull(), // draft | review | approved | scheduled | published | rejected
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
  externalUrl: text("external_url"),
  status: text("status").default("scheduled").notNull(), // scheduled | publishing | ready_to_copy | published | failed | cancelled
  error: text("error"),
  lockedAt: ts("locked_at"),
  attempts: integer("attempts").default(0).notNull(),
  nextAttemptAt: ts("next_attempt_at"), // set while waiting to retry
  recurringId: integer("recurring_id").references(() => socialRecurring.id, { onDelete: "set null" }),
  slotAt: ts("slot_at"), // the repeat occurrence this row stands for; empty for one-off posts
}, (t) => [
  // A one-off post goes to an account once; a repeat goes once per occurrence.
  uniqueIndex("social_posts_once_idx").on(t.contentItemId, t.socialAccountId).where(sql`slot_at is null`),
  unique("social_posts_slot_unq").on(t.recurringId, t.socialAccountId, t.slotAt),
  index("social_posts_due_idx").on(t.status, t.scheduledAt),
]);

/** Repeating schedules. Each occurrence becomes a row in social_posts. */
export const socialRecurring = pgTable("social_recurring", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  name: text("name").notNull(),
  contentIds: jsonb("content_ids").$type<number[]>().notNull(), // used in turn
  accountIds: jsonb("account_ids").$type<number[]>().notNull(),
  frequency: text("frequency").$type<"daily" | "weekly" | "monthly">().notNull(),
  interval: integer("interval").default(1).notNull(),
  weekdays: jsonb("weekdays").$type<number[]>().notNull(), // 0 = Sunday; weekly only
  monthDay: integer("month_day"), // monthly only
  time: text("time").notNull(), // HH:MM, Pakistan time
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: text("status").default("active").notNull(), // active | paused | ended
  createdAt: created(),
});

/** Weekly posting times used by "add to queue". */
export const socialSlots = pgTable("social_slots", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  weekday: integer("weekday").notNull(), // 0 = Sunday
  time: text("time").notNull(), // HH:MM, Pakistan time
}, (t) => [unique().on(t.businessId, t.weekday, t.time)]);

/** Picture library. Kept in the database so it works on hosting without a disk. */
export const socialMedia = pgTable("social_media", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  key: text("key").unique().notNull(), // random; part of the public address
  name: text("name").notNull(),
  alt: text("alt"),
  size: integer("size").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  data: bytea("data").notNull(),
  createdAt: created(),
});

/** What happened and who did it, shown as activity in the automation pages. */
export const socialEvents = pgTable("social_events", {
  id: serial("id").primaryKey(),
  level: text("level").default("info").notNull(), // info | warn | error
  message: text("message").notNull(),
  contentItemId: integer("content_item_id").references(() => contentItems.id, { onDelete: "set null" }),
  actor: text("actor"), // email, or empty for the scheduler
  createdAt: created(),
});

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

/** What the SEO panel changed for one public page. Pages without a row use the built-in values. */
export const seoPages = pgTable("seo_pages", {
  path: text("path").primaryKey(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
});
/** Earlier versions of seo_pages rows, for undo. */
export const seoHistory = pgTable("seo_history", {
  id: serial("id").primaryKey(),
  path: text("path").notNull(),
  before: jsonb("before").$type<Record<string, unknown>>(), // empty when the page had no changes
  actor: text("actor"),
  createdAt: created(),
});
export const seoActivity = pgTable("seo_activity", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  historyId: integer("history_id"),
  actor: text("actor"),
  createdAt: created(),
});
export const seoRedirects = pgTable("seo_redirects", {
  id: serial("id").primaryKey(),
  source: text("source").unique().notNull(), // path on this website
  target: text("target").notNull(),
  code: integer("code").default(301).notNull(), // 301 | 302
  note: text("note"),
  enabled: boolean("enabled").default(true).notNull(),
  createdAt: created(),
});
export const blogPosts = pgTable("blog_posts", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").references(() => businesses.id).notNull(),
  slug: text("slug").notNull(),
  status: text("status").default("draft").notNull(), // draft | published | scheduled
  publishAt: ts("publish_at"),
  title: text("title").notNull(),
  excerpt: text("excerpt").default("").notNull(),
  body: text("body").default("").notNull(), // sanitised HTML
  data: jsonb("data").$type<Record<string, unknown>>().notNull(), // topic, tags, author, cover, search settings (see lib/seo/blog.ts)
  createdAt: created(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
}, (t) => [unique().on(t.businessId, t.slug)]);
/** Pictures added in the SEO panel: uploaded bytes, or the address of a picture elsewhere. */
export const seoMedia = pgTable("seo_media", {
  id: serial("id").primaryKey(),
  key: text("key").unique().notNull(),
  name: text("name").notNull(),
  mime: text("mime"),
  size: integer("size"),
  data: bytea("data"),
  url: text("url"), // set instead of data for a picture on another address
  createdAt: created(),
});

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
