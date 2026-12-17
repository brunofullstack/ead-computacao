import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "./client";
import * as t from "./schema";

/**
 * Where a student left off: the first pending lesson after the last one they completed, in the
 * same discipline, or an earlier one they skipped. Null when there is nothing to resume.
 */
async function nextLesson(db: Db, userId: string) {
  const available = eq(t.lesson.status, "available");
  const [last] = await db
    .select({ disciplineId: t.lesson.disciplineId, position: t.lesson.position })
    .from(t.lessonProgress)
    .innerJoin(t.lesson, eq(t.lesson.id, t.lessonProgress.lessonId))
    .where(and(eq(t.lessonProgress.userId, userId), available))
    .orderBy(desc(t.lessonProgress.completedAt), desc(t.lesson.position))
    .limit(1);
  if (!last) return null;
  const [pending] = await db
    .select({
      id: t.lesson.id,
      position: t.lesson.position,
      title: t.lesson.title,
      durationSeconds: t.lesson.durationSeconds,
      discipline: { slug: t.discipline.slug, name: t.discipline.name },
    })
    .from(t.lesson)
    .innerJoin(t.discipline, eq(t.discipline.id, t.lesson.disciplineId))
    .leftJoin(
      t.lessonProgress,
      and(eq(t.lessonProgress.lessonId, t.lesson.id), eq(t.lessonProgress.userId, userId)),
    )
    .where(
      and(
        eq(t.lesson.disciplineId, last.disciplineId),
        available,
        isNull(t.lessonProgress.lessonId),
      ),
    )
    // Lessons after the last one come first (false sorts before true).
    .orderBy(sql`${t.lesson.position} < ${last.position}`, t.lesson.position)
    .limit(1);
  return pending ?? null;
}

async function secondsStudied(db: Db, userId: string) {
  const [row] = await db
    .select({ seconds: sql<number>`coalesce(sum(${t.lesson.durationSeconds}), 0)::int` })
    .from(t.lessonProgress)
    .innerJoin(t.lesson, eq(t.lesson.id, t.lessonProgress.lessonId))
    .where(eq(t.lessonProgress.userId, userId));
  return row?.seconds ?? 0;
}

/** What the student dashboard shows besides the per-discipline summaries. */
export async function getStudyOverview(db: Db, userId: string) {
  const [next, seconds] = await Promise.all([nextLesson(db, userId), secondsStudied(db, userId)]);
  return { nextLesson: next, secondsStudied: seconds };
}

export type StudyOverview = Awaited<ReturnType<typeof getStudyOverview>>;
export type NextLesson = NonNullable<StudyOverview["nextLesson"]>;
