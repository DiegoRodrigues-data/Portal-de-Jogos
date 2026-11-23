CREATE TABLE "assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"group_id" uuid NOT NULL,
	"title" text NOT NULL,
	"games" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"objectives" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"due_at" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"org_id" uuid NOT NULL,
	"game_id" text NOT NULL,
	"objective" text NOT NULL,
	"item" text NOT NULL,
	"correct" boolean NOT NULL,
	"tries" integer NOT NULL,
	"ms" integer NOT NULL,
	"hints" integer NOT NULL,
	"error" text,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mastery" (
	"child_id" uuid NOT NULL,
	"objective" text NOT NULL,
	"level" text NOT NULL,
	"attempts" integer NOT NULL,
	"accuracy" real,
	"clean_days" integer DEFAULT 0 NOT NULL,
	"last_at" timestamp with time zone,
	"reached_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mastery_child_id_objective_pk" PRIMARY KEY("child_id","objective")
);
--> statement-breakpoint
CREATE TABLE "mastery_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"child_id" uuid NOT NULL,
	"objective" text NOT NULL,
	"from_level" text NOT NULL,
	"to_level" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mastery_feedback" (
	"child_id" uuid NOT NULL,
	"objective" text NOT NULL,
	"user_id" uuid NOT NULL,
	"verdict" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mastery_feedback_child_id_objective_user_id_pk" PRIMARY KEY("child_id","objective","user_id")
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"child_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"author_name" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "children" ADD COLUMN "daily_limit_min" integer;--> statement-breakpoint
ALTER TABLE "orgs" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "orgs" ADD COLUMN "daily_limit_min" integer;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "noise" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "reflection" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "weekly_email" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_org_id_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_attempts" ADD CONSTRAINT "item_attempts_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_attempts" ADD CONSTRAINT "item_attempts_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mastery" ADD CONSTRAINT "mastery_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mastery_events" ADD CONSTRAINT "mastery_events_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mastery_feedback" ADD CONSTRAINT "mastery_feedback_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assignments_group_idx" ON "assignments" USING btree ("group_id","created_at");--> statement-breakpoint
CREATE INDEX "attempts_child_obj_idx" ON "item_attempts" USING btree ("child_id","objective","at");--> statement-breakpoint
CREATE INDEX "attempts_org_idx" ON "item_attempts" USING btree ("org_id","at");--> statement-breakpoint
CREATE INDEX "mastery_events_child_idx" ON "mastery_events" USING btree ("child_id","at");--> statement-breakpoint
CREATE INDEX "notes_child_idx" ON "notes" USING btree ("child_id","created_at");