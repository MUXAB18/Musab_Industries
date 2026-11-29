CREATE TABLE "social_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"level" text DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"content_item_id" integer,
	"actor" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "social_media" (
	"id" serial PRIMARY KEY NOT NULL,
	"business_id" integer NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"alt" text,
	"size" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "social_media_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "social_recurring" (
	"id" serial PRIMARY KEY NOT NULL,
	"business_id" integer NOT NULL,
	"name" text NOT NULL,
	"content_ids" jsonb NOT NULL,
	"account_ids" jsonb NOT NULL,
	"frequency" text NOT NULL,
	"interval" integer DEFAULT 1 NOT NULL,
	"weekdays" jsonb NOT NULL,
	"month_day" integer,
	"time" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "social_slots" (
	"id" serial PRIMARY KEY NOT NULL,
	"business_id" integer NOT NULL,
	"weekday" integer NOT NULL,
	"time" text NOT NULL,
	CONSTRAINT "social_slots_business_id_weekday_time_unique" UNIQUE("business_id","weekday","time")
);
--> statement-breakpoint
ALTER TABLE "social_posts" DROP CONSTRAINT "social_posts_content_item_id_social_account_id_unique";--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "media" jsonb;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "variants" jsonb;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "add_link" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "link_url" text;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "plan" jsonb;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "source_key" text;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "created_by" text;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "approved_by" text;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "social_accounts" ADD COLUMN "last_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "social_accounts" ADD COLUMN "last_error" text;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "external_url" text;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "next_attempt_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "recurring_id" integer;--> statement-breakpoint
ALTER TABLE "social_posts" ADD COLUMN "slot_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "social_events" ADD CONSTRAINT "social_events_content_item_id_content_items_id_fk" FOREIGN KEY ("content_item_id") REFERENCES "public"."content_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_media" ADD CONSTRAINT "social_media_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_recurring" ADD CONSTRAINT "social_recurring_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_slots" ADD CONSTRAINT "social_slots_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_recurring_id_social_recurring_id_fk" FOREIGN KEY ("recurring_id") REFERENCES "public"."social_recurring"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "social_posts_once_idx" ON "social_posts" USING btree ("content_item_id","social_account_id") WHERE slot_at is null;--> statement-breakpoint
CREATE INDEX "social_posts_due_idx" ON "social_posts" USING btree ("status","scheduled_at");--> statement-breakpoint
ALTER TABLE "content_items" ADD CONSTRAINT "content_items_source_key_unique" UNIQUE("source_key");--> statement-breakpoint
ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_slot_unq" UNIQUE("recurring_id","social_account_id","slot_at");