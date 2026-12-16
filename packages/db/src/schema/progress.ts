import { index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { discipline, lesson } from "./curriculum";

const userId = () =>
  text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
const disciplineId = () =>
  integer()
    .notNull()
    .references(() => discipline.id);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: userId(),
    lessonId: integer()
      .notNull()
      .references(() => lesson.id, { onDelete: "cascade" }),
    completedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] }), index().on(t.lessonId)],
);

/** Kept even when new lessons appear, so finished work is never taken back. */
export const disciplineCompletion = pgTable(
  "discipline_completion",
  {
    userId: userId(),
    disciplineId: disciplineId(),
    completedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.disciplineId] })],
);

/** "I already know this": opens dependent disciplines without counting as completed. */
export const disciplineWaiver = pgTable(
  "discipline_waiver",
  {
    userId: userId(),
    disciplineId: disciplineId(),
    declaredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.disciplineId] })],
);
