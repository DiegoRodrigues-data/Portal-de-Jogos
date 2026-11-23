CREATE TABLE "learn_memory" (
	"child_id" uuid NOT NULL,
	"game_id" text NOT NULL,
	"data" jsonb NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learn_memory_child_id_game_id_pk" PRIMARY KEY("child_id","game_id")
);
--> statement-breakpoint
ALTER TABLE "learn_memory" ADD CONSTRAINT "learn_memory_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;