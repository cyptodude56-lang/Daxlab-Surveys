CREATE TABLE "ip_check" (
	"ip" text PRIMARY KEY NOT NULL,
	"is_proxy" boolean NOT NULL,
	"type" text,
	"iso_code" text,
	"risk" integer,
	"provider" text NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "device_seen" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "device_seen" ADD COLUMN "ip_type" text;--> statement-breakpoint
ALTER TABLE "device_seen" ADD COLUMN "is_proxy" boolean;--> statement-breakpoint
ALTER TABLE "device_seen" ADD COLUMN "context" text;--> statement-breakpoint
ALTER TABLE "risk_event" ADD COLUMN "detail" text;--> statement-breakpoint
ALTER TABLE "risk_event" ADD COLUMN "ip" text;