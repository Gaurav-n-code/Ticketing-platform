CREATE INDEX "events_updated_at_idx" ON "events" USING btree ("updated_at");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_email_format_check" CHECK ("bookings"."user_email" ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$');--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_name_non_empty_check" CHECK (char_length(trim("events"."name")) > 0);--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_description_non_empty_check" CHECK (char_length(trim("events"."description")) > 0);--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_venue_non_empty_check" CHECK (char_length(trim("events"."venue")) > 0);--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_pricing_rules_shape_check" CHECK (jsonb_typeof("events"."pricing_rules") = 'object'
        AND "events"."pricing_rules" ? 'timeBased'
        AND "events"."pricing_rules" ? 'demandBased'
        AND "events"."pricing_rules" ? 'inventoryBased');