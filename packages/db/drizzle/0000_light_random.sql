CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_email" varchar(320) NOT NULL,
	"quantity" integer NOT NULL,
	"price_paid" numeric(10, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_quantity_positive_check" CHECK ("bookings"."quantity" > 0),
	CONSTRAINT "bookings_price_paid_positive_check" CHECK ("bookings"."price_paid" >= 0)
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"venue" varchar(255) NOT NULL,
	"event_date" timestamp with time zone NOT NULL,
	"total_tickets" integer NOT NULL,
	"booked_tickets" integer DEFAULT 0 NOT NULL,
	"base_price" numeric(10, 2) NOT NULL,
	"current_price" numeric(10, 2) NOT NULL,
	"floor_price" numeric(10, 2) NOT NULL,
	"ceiling_price" numeric(10, 2) NOT NULL,
	"pricing_rules" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_total_tickets_positive_check" CHECK ("events"."total_tickets" > 0),
	CONSTRAINT "events_booked_tickets_range_check" CHECK ("events"."booked_tickets" >= 0 AND "events"."booked_tickets" <= "events"."total_tickets"),
	CONSTRAINT "events_base_price_positive_check" CHECK ("events"."base_price" >= 0),
	CONSTRAINT "events_current_price_positive_check" CHECK ("events"."current_price" >= 0),
	CONSTRAINT "events_floor_price_positive_check" CHECK ("events"."floor_price" >= 0),
	CONSTRAINT "events_ceiling_price_positive_check" CHECK ("events"."ceiling_price" >= 0),
	CONSTRAINT "events_price_bounds_check" CHECK ("events"."floor_price" <= "events"."base_price"
        AND "events"."floor_price" <= "events"."current_price"
        AND "events"."base_price" <= "events"."ceiling_price"
        AND "events"."current_price" <= "events"."ceiling_price")
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "bookings_event_id_idx" ON "bookings" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "bookings_user_email_idx" ON "bookings" USING btree ("user_email");--> statement-breakpoint
CREATE INDEX "bookings_created_at_idx" ON "bookings" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "bookings_event_created_at_idx" ON "bookings" USING btree ("event_id","created_at");--> statement-breakpoint
CREATE INDEX "events_event_date_idx" ON "events" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "events_current_price_idx" ON "events" USING btree ("current_price");