ALTER TABLE "users" ADD COLUMN "idv_status" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "idv_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_idv_status" CHECK ("users"."idv_status" is null or "users"."idv_status" in ('verified', 'over_18', 'pending', 'needs_submission', 'rejected', 'not_found'));