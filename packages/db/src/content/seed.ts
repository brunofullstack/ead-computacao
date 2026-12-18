import { eq, notInArray, sql } from "drizzle-orm";
import type { Db } from "../client";
import * as t from "../schema";
import type { Books, Curriculum } from "./files";

const DEMO_LESSONS = 3;

/** Updates the curriculum in place. Safe to run on every deploy. */
export async function seedCurriculum(db: Db, curriculum: Curriculum) {
  await db.transaction(async (tx) => {
    await tx
      .insert(t.stage)
      .values(curriculum.stages)
      .onConflictDoUpdate({ target: t.stage.number, set: { name: sql`excluded.name` } });

    const slugs = curriculum.disciplines.map((d) => d.slug);
    const removed = await tx
      .select({ slug: t.discipline.slug })
      .from(t.discipline)
      .where(notInArray(t.discipline.slug, slugs));
    if (removed.length > 0) {
      // Deleting would erase student progress, so a person has to decide.
      throw new Error(`Disciplines missing from the data: ${removed.map((d) => d.slug).join()}`);
    }

    const ids = new Map<string, number>();
    for (const d of curriculum.disciplines) {
      const values = {
        name: d.name,
        stageNumber: d.stage,
        position: d.order,
        playlistId: d.source.youtube.playlistId,
        sourceUrl: d.source.originalUrl,
        readingListUrl: d.readingListUrl,
      };
      const [row] = await tx
        .insert(t.discipline)
        .values({ slug: d.slug, ...values })
        .onConflictDoUpdate({ target: t.discipline.slug, set: values })
        .returning({ id: t.discipline.id });
      ids.set(d.slug, row!.id);
    }

    await tx.delete(t.prerequisite);
    await tx.insert(t.prerequisite).values(
      curriculum.disciplines.flatMap((d) =>
        d.prerequisites.map((p) => ({
          disciplineId: ids.get(d.slug)!,
          requiredDisciplineId: ids.get(p)!,
        })),
      ),
    );

    // No student data points to specializations, so they can be recreated.
    await tx.delete(t.specialization);
    for (const [index, s] of curriculum.specializations.entries()) {
      const [row] = await tx
        .insert(t.specialization)
        .values({
          slug: s.slug,
          name: s.name,
          position: index + 1,
          status: s.status,
          areas: s.areas,
        })
        .returning({ id: t.specialization.id });
      if (s.courses.length === 0) continue;
      await tx.insert(t.specializationCourse).values(
        s.courses.map(({ source, ...course }, i) => ({
          ...course,
          specializationId: row!.id,
          position: i + 1,
          provider: source.provider,
          originalUrl: source.originalUrl,
          author: source.author,
          institution: source.institution,
          license: source.license,
        })),
      );
    }
  });
}

/** Replaces the reading lists. Runs after the curriculum; no student data points to books. */
export async function seedBooks(db: Db, books: Books) {
  await db.transaction(async (tx) => {
    const disciplines = await tx
      .select({ id: t.discipline.id, slug: t.discipline.slug })
      .from(t.discipline);
    const ids = new Map(disciplines.map((d) => [d.slug, d.id]));
    const rows = Object.entries(books).flatMap(([slug, list]) => {
      const disciplineId = ids.get(slug);
      if (disciplineId === undefined) throw new Error(`Books of an unknown discipline: ${slug}`);
      return list.map((book, i) => ({ ...book, disciplineId, position: i + 1 }));
    });
    await tx.delete(t.book);
    if (rows.length > 0) await tx.insert(t.book).values(rows);
  });
}

/** Placeholder lessons for disciplines that have none. For development and tests only. */
export async function seedDemoLessons(db: Db) {
  const disciplines = await db
    .select({ id: t.discipline.id, sourceUrl: t.discipline.sourceUrl })
    .from(t.discipline)
    .leftJoin(t.lesson, eq(t.lesson.disciplineId, t.discipline.id))
    .where(sql`${t.lesson.id} is null`);
  if (disciplines.length === 0) return;
  await db.insert(t.lesson).values(
    disciplines.flatMap((d) =>
      Array.from({ length: DEMO_LESSONS }, (_, i) => ({
        disciplineId: d.id,
        position: i + 1,
        provider: "demo" as const,
        externalId: `demo-${i + 1}`,
        originalUrl: d.sourceUrl,
        title: `Aula de demonstração ${i + 1}`,
        durationSeconds: 600 * (i + 1),
        // The last one shows what a lesson without embed looks like.
        embeddable: i < DEMO_LESSONS - 1,
        syncedAt: new Date(),
      })),
    ),
  );
}
