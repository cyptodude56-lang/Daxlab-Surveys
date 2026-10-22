ALTER TYPE "public"."withdrawal_status" ADD VALUE 'unconfirmed' BEFORE 'pending';--> statement-breakpoint
ALTER TYPE "public"."withdrawal_status" ADD VALUE 'cancelled';--> statement-breakpoint
CREATE TABLE "admin_audit" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "admin_audit_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"admin_id" text NOT NULL,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"details" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "code_hash" text;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "code_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "code_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "flags" text;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "reviewed_by" text;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "admin_note" text;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "payout_ref" text;--> statement-breakpoint
ALTER TABLE "withdrawal" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "withdrawal_user_idx" ON "withdrawal" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "withdrawal_status_idx" ON "withdrawal" USING btree ("status");