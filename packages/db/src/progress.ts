import { disciplineState } from "@ead/core";
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "./client";
import * as t from "./schema";

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type ProgressResult = "ok" | "not_found" | "locked";

export async function loadStudentSets(db: Db | Tx, userId: string) {
  const completed = await db
    .select({ slug: t.discipline.slug })
    .from(t.disciplineCompletion)
    .innerJoin(t.discipline, eq(t.discipline.id, t.disciplineCompletion.disciplineId))
    .where(eq(t.disciplineCompletion.userId, userId));
  const waived = await db
    .select({ slug: t.discipline.slug })
    .from(t.disciplineWaiver)
    .innerJoin(t.discipline, eq(t.discipline.id, t.disciplineWaiver.disciplineId))
    .where(eq(t.disciplineWaiver.userId, userId));
  return {
    completed: new Set(completed.map((d) => d.slug)),
    waived: new Set(waived.map((d) => d.slug)),
  };
}

export async function loadPrerequisites(db: Db | Tx) {
  const rows = await db
    .select({ id: t.prerequisite.disciplineId, required: t.discipline.slug })
    .from(t.prerequisite)
    .innerJoin(t.discipline, eq(t.discipline.id, t.prerequisite.requiredDisciplineId))
    .orderBy(t.discipline.stageNumber, t.discipline.position);
  const byDiscipline = new Map<number, string[]>();
  for (const { id, required } of rows) {
    byDiscipline.set(id, [...(byDiscipline.get(id) ?? []), required]);
  }
  return byDiscipline;
}

async function isLocked(tx: Tx, userId: string, discipline: { id: number; slug: string }) {
  const { completed, waived } = await loadStudentSets(tx, userId);
  const prerequisites = (await loadPrerequisites(tx)).get(discipline.id) ?? [];
  const state = disciplineState({ slug: discipline.slug, prerequisites }, completed, waived);
  return state.status === "locked";
}

/** Serializes changes by the same student, so that parallel requests see each other. */
async function lockStudent(tx: Tx, userId: string) {
  await tx.select({ id: t.user.id }).from(t.user).where(eq(t.user.id, userId)).for("update");
}

export function markLesson(db: Db, userId: string, lessonId: number): Promise<ProgressResult> {
  return db.transaction(async (tx) => {
    await lockStudent(tx, userId);
    const [found] = await tx
      .select({ id: t.discipline.id, slug: t.discipline.slug })
      .from(t.lesson)
      .innerJoin(t.discipline, eq(t.discipline.id, t.lesson.disciplineId))
      .where(and(eq(t.lesson.id, lessonId), eq(t.lesson.status, "available")));
    if (!found) return "not_found";
    if (await isLocked(tx, userId, found)) return "locked";

    await tx.insert(t.lessonProgress).values({ userId, lessonId }).onConflictDoNothing();
    await completeFinishedStudents(tx, found.id, userId);
    return "ok";
  });
}

/** Also undoes the completion of the discipline. */
export function unmarkLesson(db: Db, userId: string, lessonId: number): Promise<ProgressResult> {
  return db.transaction(async (tx) => {
    await lockStudent(tx, userId);
    const [found] = await tx
      .select({ disciplineId: t.lesson.disciplineId })
      .from(t.lesson)
      .where(eq(t.lesson.id, lessonId));
    if (!found) return "not_found";
    const deleted = await tx
      .delete(t.lessonProgress)
      .where(and(eq(t.lessonProgress.userId, userId), eq(t.lessonProgress.lessonId, lessonId)))
      .returning({ lessonId: t.lessonProgress.lessonId });
    if (deleted.length > 0) {
      await tx
        .delete(t.disciplineCompletion)
        .where(
          and(
            eq(t.disciplineCompletion.userId, userId),
            eq(t.disciplineCompletion.disciplineId, found.disciplineId),
          ),
        );
    }
    return "ok";
  });
}

export function setWaiver(
  db: Db,
  userId: string,
  slug: string,
  waived: boolean,
): Promise<ProgressResult> {
  return db.transaction(async (tx) => {
    await lockStudent(tx, userId);
    const [found] = await tx
      .select({ id: t.discipline.id, slug: t.discipline.slug })
      .from(t.discipline)
      .where(eq(t.discipline.slug, slug));
    if (!found) return "not_found";
    if (waived) {
      if (await isLocked(tx, userId, found)) return "locked";
      await tx
        .insert(t.disciplineWaiver)
        .values({ userId, disciplineId: found.id })
        .onConflictDoNothing();
    } else {
      await tx
        .delete(t.disciplineWaiver)
        .where(
          and(eq(t.disciplineWaiver.userId, userId), eq(t.disciplineWaiver.disciplineId, found.id)),
        );
    }
    return "ok";
  });
}

/** Records the completion for whoever finished every available lesson. */
export async function completeFinishedStudents(tx: Tx, disciplineId: number, userId?: string) {
  const available = and(eq(t.lesson.disciplineId, disciplineId), eq(t.lesson.status, "available"));
  const total = tx.$count(t.lesson, available);
  const finished = await tx
    .select({ userId: t.lessonProgress.userId })
    .from(t.lessonProgress)
    .innerJoin(t.lesson, eq(t.lesson.id, t.lessonProgress.lessonId))
    .where(and(available, userId ? eq(t.lessonProgress.userId, userId) : undefined))
    .groupBy(t.lessonProgress.userId)
    .having(sql`count(*) = ${await total}`);
  if (finished.length === 0) return;
  await tx
    .insert(t.disciplineCompletion)
    .values(finished.map((f) => ({ userId: f.userId, disciplineId })))
    .onConflictDoNothing();
}

/** Everything recorded about a student's studies, for the personal data export. */
export async function exportProgress(db: Db, userId: string) {
  const [lessons, completions, waivers] = await Promise.all([
    db
      .select({
        discipline: t.discipline.slug,
        lessonUrl: t.lesson.originalUrl,
        completedAt: t.lessonProgress.completedAt,
      })
      .from(t.lessonProgress)
      .innerJoin(t.lesson, eq(t.lesson.id, t.lessonProgress.lessonId))
      .innerJoin(t.discipline, eq(t.discipline.id, t.lesson.disciplineId))
      .where(eq(t.lessonProgress.userId, userId)),
    db
      .select({ discipline: t.discipline.slug, completedAt: t.disciplineCompletion.completedAt })
      .from(t.disciplineCompletion)
      .innerJoin(t.discipline, eq(t.discipline.id, t.disciplineCompletion.disciplineId))
      .where(eq(t.disciplineCompletion.userId, userId)),
    db
      .select({ discipline: t.discipline.slug, declaredAt: t.disciplineWaiver.declaredAt })
      .from(t.disciplineWaiver)
      .innerJoin(t.discipline, eq(t.discipline.id, t.disciplineWaiver.disciplineId))
      .where(eq(t.disciplineWaiver.userId, userId)),
  ]);
  return { lessons, completions, waivers };
}
