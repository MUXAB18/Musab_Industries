ALTER TABLE "social_accounts" ADD COLUMN "shared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- LinkedIn was one group page for every business before this column existed.
UPDATE "social_accounts" SET "shared" = true WHERE "platform" = 'linkedin';
