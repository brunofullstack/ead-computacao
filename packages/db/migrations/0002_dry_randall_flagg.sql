CREATE TABLE "book" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "book_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"discipline_id" integer NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"authors" text,
	"year" text,
	"edition" text,
	"isbn" text,
	"description" text,
	"online_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "book_disciplineId_position_unique" UNIQUE("discipline_id","position")
);
--> statement-breakpoint
ALTER TABLE "book" ADD CONSTRAINT "book_discipline_id_discipline_id_fk" FOREIGN KEY ("discipline_id") REFERENCES "public"."discipline"("id") ON DELETE cascade ON UPDATE no action;