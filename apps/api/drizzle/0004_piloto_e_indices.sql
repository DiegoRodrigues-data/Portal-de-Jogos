ALTER TABLE "mastery_feedback" ADD COLUMN IF NOT EXISTS "level" text;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "guardian_links_child_idx" ON "guardian_links" USING btree ("child_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "attempts_session_idx" ON "item_attempts" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "refresh_tokens_family_idx" ON "refresh_tokens" USING btree ("family_id");