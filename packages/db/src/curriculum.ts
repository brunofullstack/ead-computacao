import { disciplineState, progressPercent } from "@ead/core";
import { and, asc, eq, max, min, sql } from "drizzle-orm";
import type { Db } from "./client";
import { loadPrerequisites, loadStudentSets } from "./progress";
import * as t from "./schema";

/** All disciplines in curriculum order, with the state for a student or a visitor. */
export async function listDisciplines(db: Db, userId?: string) {
  const none = new Set<string>();
  const [disciplines, prerequisites, counts, student] = await Promise.all([
    db
      .select()
      .from(t.discipline)
      .orderBy(asc(t.discipline.stageNumber), asc(t.discipline.position)),
    loadPrerequisites(db),
    db
      .select({
        disciplineId: t.lesson.disciplineId,
        total: sql<number>`count(*)::int`,
        completed: sql<number>`count(${t.lessonProgress.lessonId})::int`,
      })
      .from(t.lesson)
      .leftJoin(
        t.lessonProgress,
        and(eq(t.lessonProgress.lessonId, t.lesson.id), eq(t.lessonProgress.userId, userId ?? "")),
      )
      .where(eq(t.lesson.status, "available"))
      .groupBy(t.lesson.disciplineId),
    userId ? loadStudentSets(db, userId) : { completed: none, waived: none },
  ]);
  const names = new Map(disciplines.map((d) => [d.slug, d.name]));
  const lessonCounts = new Map(counts.map((c) => [c.disciplineId, c]));
  const named = (slugs: string[]) => slugs.map((slug) => ({ slug, name: names.get(slug)! }));

  return disciplines.map((d) => {
    const required = prerequisites.get(d.id) ?? [];
    const { total = 0, completed = 0 } = lessonCounts.get(d.id) ?? {};
    const state = disciplineState(
      { slug: d.slug, prerequisites: required },
      student.completed,
      student.waived,
    );
    return {
      id: d.id,
      slug: d.slug,
      name: d.name,
      stage: d.stageNumber,
      position: d.position,
      sourceUrl: d.sourceUrl,
      readingListUrl: d.readingListUrl,
      prerequisites: named(required),
      status: state.status,
      missing: named(state.missing),
      lessons: { total, completed, percent: progressPercent(completed, total) },
    };
  });
}

export type DisciplineSummary = Awaited<ReturnType<typeof listDisciplines>>[number];

export async function getCurriculum(db: Db, userId?: string) {
  const [stages, disciplines] = await Promise.all([
    db.select({ number: t.stage.number, name: t.stage.name }).from(t.stage).orderBy(t.stage.number),
    listDisciplines(db, userId),
  ]);
  return stages.map((stage) => ({
    ...stage,
    disciplines: disciplines.filter((d) => d.stage === stage.number),
  }));
}

export async function getDiscipline(db: Db, slug: string, userId?: string) {
  const discipline = (await listDisciplines(db, userId)).find((d) => d.slug === slug);
  if (!discipline) return null;
  const lessonList = await db
    .select({
      id: t.lesson.id,
      position: t.lesson.position,
      provider: t.lesson.provider,
      externalId: t.lesson.externalId,
      originalUrl: t.lesson.originalUrl,
      title: t.lesson.title,
      durationSeconds: t.lesson.durationSeconds,
      author: t.lesson.author,
      institution: t.lesson.institution,
      license: t.lesson.license,
      embeddable: t.lesson.embeddable,
      completedAt: t.lessonProgress.completedAt,
    })
    .from(t.lesson)
    .leftJoin(
      t.lessonProgress,
      and(eq(t.lessonProgress.lessonId, t.lesson.id), eq(t.lessonProgress.userId, userId ?? "")),
    )
    .where(and(eq(t.lesson.disciplineId, discipline.id), eq(t.lesson.status, "available")))
    .orderBy(t.lesson.position);
  return { ...discipline, lessonList };
}

export type DisciplineDetail = NonNullable<Awaited<ReturnType<typeof getDiscipline>>>;
export type Lesson = DisciplineDetail["lessonList"][number];

export function listBooks(db: Db, disciplineId: number) {
  return db
    .select({
      id: t.book.id,
      title: t.book.title,
      authors: t.book.authors,
      year: t.book.year,
      edition: t.book.edition,
      isbn: t.book.isbn,
      description: t.book.description,
      onlineUrl: t.book.onlineUrl,
      cover: t.book.cover,
    })
    .from(t.book)
    .where(eq(t.book.disciplineId, disciplineId))
    .orderBy(t.book.position);
}

export type Book = Awaited<ReturnType<typeof listBooks>>[number];

export function listSpecializations(db: Db) {
  return db
    .select({
      slug: t.specialization.slug,
      name: t.specialization.name,
      status: t.specialization.status,
      areas: t.specialization.areas,
      courseCount: db.$count(
        t.specializationCourse,
        eq(t.specializationCourse.specializationId, t.specialization.id),
      ),
    })
    .from(t.specialization)
    .orderBy(t.specialization.position);
}

export async function getSpecialization(db: Db, slug: string) {
  const [specialization] = await db
    .select()
    .from(t.specialization)
    .where(eq(t.specialization.slug, slug));
  if (!specialization) return null;
  const courses = await db
    .select()
    .from(t.specializationCourse)
    .where(eq(t.specializationCourse.specializationId, specialization.id))
    .orderBy(t.specializationCourse.position);
  return { ...specialization, courses };
}

/** Oldest refresh among the disciplines, to detect a sync that stopped working. */
export async function oldestSync(db: Db) {
  const perDiscipline = db
    .select({ syncedAt: max(t.lesson.syncedAt).as("last_sync") })
    .from(t.lesson)
    .where(eq(t.lesson.provider, "youtube"))
    .groupBy(t.lesson.disciplineId)
    .as("per_discipline");
  const [row] = await db.select({ oldest: min(perDiscipline.syncedAt) }).from(perDiscipline);
  return row?.oldest ? new Date(row.oldest) : null;
}
