CREATE TYPE "public"."lesson_provider" AS ENUM('youtube', 'demo');--> statement-breakpoint
CREATE TYPE "public"."lesson_status" AS ENUM('available', 'unavailable');--> statement-breakpoint
CREATE TABLE "discipline" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "discipline_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"stage_number" integer NOT NULL,
	"position" integer NOT NULL,
	"playlist_id" text NOT NULL,
	"source_url" text NOT NULL,
	"reading_list_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "discipline_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "lesson" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "lesson_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"discipline_id" integer NOT NULL,
	"position" integer NOT NULL,
	"provider" "lesson_provider" NOT NULL,
	"external_id" text NOT NULL,
	"original_url" text NOT NULL,
	"status" "lesson_status" DEFAULT 'available' NOT NULL,
	"title" text,
	"duration_seconds" integer,
	"author" text,
	"institution" text,
	"license" text,
	"embeddable" boolean,
	"synced_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_disciplineId_externalId_unique" UNIQUE("discipline_id","external_id")
);
--> statement-breakpoint
CREATE TABLE "prerequisite" (
	"discipline_id" integer NOT NULL,
	"required_discipline_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prerequisite_discipline_id_required_discipline_id_pk" PRIMARY KEY("discipline_id","required_discipline_id"),
	CONSTRAINT "prerequisite_not_self" CHECK ("prerequisite"."discipline_id" <> "prerequisite"."required_discipline_id")
);
--> statement-breakpoint
CREATE TABLE "specialization" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "specialization_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"status" text NOT NULL,
	"areas" text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "specialization_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "specialization_course" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "specialization_course_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"specialization_id" integer NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"duration" text,
	"workload" text,
	"topics" text[] NOT NULL,
	"note" text,
	"provider" text NOT NULL,
	"original_url" text NOT NULL,
	"author" text,
	"institution" text,
	"license" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "specialization_course_specializationId_position_unique" UNIQUE("specialization_id","position")
);
--> statement-breakpoint
CREATE TABLE "stage" (
	"number" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discipline_completion" (
	"user_id" text NOT NULL,
	"discipline_id" integer NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "discipline_completion_user_id_discipline_id_pk" PRIMARY KEY("user_id","discipline_id")
);
--> statement-breakpoint
CREATE TABLE "discipline_waiver" (
	"user_id" text NOT NULL,
	"discipline_id" integer NOT NULL,
	"declared_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "discipline_waiver_user_id_discipline_id_pk" PRIMARY KEY("user_id","discipline_id")
);
--> statement-breakpoint
CREATE TABLE "lesson_progress" (
	"user_id" text NOT NULL,
	"lesson_id" integer NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_progress_user_id_lesson_id_pk" PRIMARY KEY("user_id","lesson_id")
);
--> statement-breakpoint
ALTER TABLE "discipline" ADD CONSTRAINT "discipline_stage_number_stage_number_fk" FOREIGN KEY ("stage_number") REFERENCES "public"."stage"("number") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_discipline_id_discipline_id_fk" FOREIGN KEY ("discipline_id") REFERENCES "public"."discipline"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prerequisite" ADD CONSTRAINT "prerequisite_discipline_id_discipline_id_fk" FOREIGN KEY ("discipline_id") REFERENCES "public"."discipline"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prerequisite" ADD CONSTRAINT "prerequisite_required_discipline_id_discipline_id_fk" FOREIGN KEY ("required_discipline_id") REFERENCES "public"."discipline"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "specialization_course" ADD CONSTRAINT "specialization_course_specialization_id_specialization_id_fk" FOREIGN KEY ("specialization_id") REFERENCES "public"."specialization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discipline_completion" ADD CONSTRAINT "discipline_completion_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discipline_completion" ADD CONSTRAINT "discipline_completion_discipline_id_discipline_id_fk" FOREIGN KEY ("discipline_id") REFERENCES "public"."discipline"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discipline_waiver" ADD CONSTRAINT "discipline_waiver_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discipline_waiver" ADD CONSTRAINT "discipline_waiver_discipline_id_discipline_id_fk" FOREIGN KEY ("discipline_id") REFERENCES "public"."discipline"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_synced_at_index" ON "lesson" USING btree ("synced_at");--> statement-breakpoint
CREATE INDEX "lesson_progress_lesson_id_index" ON "lesson_progress" USING btree ("lesson_id");