import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { timestamps } from "./auth";

const id = () => integer().primaryKey().generatedAlwaysAsIdentity();

export const stage = pgTable("stage", {
  number: integer().primaryKey(),
  name: text().notNull(),
  ...timestamps,
});

export const discipline = pgTable("discipline", {
  id: id(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  stageNumber: integer()
    .notNull()
    .references(() => stage.number),
  position: integer().notNull(),
  playlistId: text().notNull(),
  sourceUrl: text().notNull(),
  readingListUrl: text().notNull(),
  ...timestamps,
});

export const prerequisite = pgTable(
  "prerequisite",
  {
    disciplineId: integer()
      .notNull()
      .references(() => discipline.id, { onDelete: "cascade" }),
    requiredDisciplineId: integer()
      .notNull()
      .references(() => discipline.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.disciplineId, t.requiredDisciplineId] }),
    check("prerequisite_not_self", sql`${t.disciplineId} <> ${t.requiredDisciplineId}`),
  ],
);

/** `demo` lessons are placeholders for development, removed by the first real sync. */
export const lessonProvider = pgEnum("lesson_provider", ["youtube", "demo"]);
export const lessonStatus = pgEnum("lesson_status", ["available", "unavailable"]);

/**
 * Nullable columns hold data from the YouTube API, which must be refreshed or
 * erased within 30 days. The row itself stays, to preserve student progress.
 */
export const lesson = pgTable(
  "lesson",
  {
    id: id(),
    disciplineId: integer()
      .notNull()
      .references(() => discipline.id),
    position: integer().notNull(),
    provider: lessonProvider().notNull(),
    externalId: text().notNull(),
    originalUrl: text().notNull(),
    status: lessonStatus().notNull().default("available"),
    title: text(),
    durationSeconds: integer(),
    author: text(),
    institution: text(),
    license: text(),
    embeddable: boolean(),
    syncedAt: timestamp({ withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [unique().on(t.disciplineId, t.externalId), index().on(t.syncedAt)],
);

/** Books recommended by the upstream curriculum. `onlineUrl` is set only for free ones. */
export const book = pgTable(
  "book",
  {
    id: id(),
    disciplineId: integer()
      .notNull()
      .references(() => discipline.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    title: text().notNull(),
    authors: text(),
    year: text(),
    edition: text(),
    isbn: text(),
    description: text(),
    onlineUrl: text(),
    /** File name in the web app's /livros/capas. */
    cover: text(),
    ...timestamps,
  },
  (t) => [unique().on(t.disciplineId, t.position)],
);

export const specialization = pgTable("specialization", {
  id: id(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  position: integer().notNull(),
  status: text({ enum: ["available", "under_construction", "planned"] }).notNull(),
  areas: text().array().notNull(),
  ...timestamps,
});

export const specializationCourse = pgTable(
  "specialization_course",
  {
    id: id(),
    specializationId: integer()
      .notNull()
      .references(() => specialization.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    name: text().notNull(),
    duration: text(),
    workload: text(),
    topics: text().array().notNull(),
    note: text(),
    provider: text().notNull(),
    originalUrl: text().notNull(),
    author: text(),
    institution: text(),
    license: text(),
    ...timestamps,
  },
  (t) => [unique().on(t.specializationId, t.position)],
);
