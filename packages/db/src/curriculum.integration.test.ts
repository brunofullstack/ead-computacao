import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, expect, it } from "vitest";
import { readBooks, readCuration, readCurriculum, type Curriculum } from "./content/files";
import { seedBooks, seedCurriculum, seedDemoLessons } from "./content/seed";
import { purgeStaleLessons, syncLessons } from "./content/sync";
import type { Video } from "./content/youtube";
import {
  exportProgress,
  getCurriculum,
  getDiscipline,
  getSpecialization,
  listBooks,
  listDisciplines,
  markLesson,
  oldestSync,
  setWaiver,
  unmarkLesson,
} from "./index";
import * as t from "./schema";
import { describeWithDb } from "./test-db";

const student = "student";
const first = "geometria-analitica";
const second = "calculo-i"; // requires only the first

const videos = (...ids: string[]): Video[] =>
  ids.map((id) => ({
    id,
    title: `Aula ${id}`,
    channel: "Canal",
    durationSeconds: 60,
    license: "youtube",
    embeddable: true,
  }));

describeWithDb("curriculum", (getDb) => {
  let curriculum: Curriculum;

  beforeAll(async () => {
    curriculum = await readCurriculum();
  });

  beforeEach(async () => {
    const db = getDb();
    await db.delete(t.user);
    await db.delete(t.lesson);
    await seedCurriculum(db, curriculum);
    await db.insert(t.user).values({ id: student, name: "Ada", email: "ada@example.com" });
    await syncLessons(db, async () => videos("a", "b"), {});
  });

  const detail = async (slug: string) => (await getDiscipline(getDb(), slug, student))!;
  const status = async (slug: string) => (await detail(slug)).status;
  async function finish(slug: string) {
    for (const { id } of (await detail(slug)).lessonList) await markLesson(getDb(), student, id);
  }

  it("seeds the whole curriculum and can run again", async () => {
    const before = await listDisciplines(getDb());
    await seedCurriculum(getDb(), curriculum);
    expect(await listDisciplines(getDb())).toEqual(before);
    expect(before).toHaveLength(35);
    expect(before.flatMap((d) => d.prerequisites)).toHaveLength(31);
    const stages = await getCurriculum(getDb());
    expect(stages.map((s) => s.disciplines.length)).toEqual([5, 5, 5, 5, 5, 5, 5]);
    expect((await getSpecialization(getDb(), "devops"))!.courses).toHaveLength(14);
  });

  it("replaces the reading lists on every seed", async () => {
    const books = await readBooks();
    expect(Object.keys(books).sort()).toEqual(curriculum.disciplines.map((d) => d.slug).sort());
    await seedBooks(getDb(), books);
    await seedBooks(getDb(), books);
    const { id } = await detail(second);
    expect((await listBooks(getDb(), id)).map((b) => b.title)).toEqual([
      "Cálculo: Volume I",
      "Um Curso de Cálculo - Vol. 1",
      "Cálculo com Geometria Analítica",
    ]);
    await expect(seedBooks(getDb(), { nope: [] })).rejects.toThrow("unknown discipline");
    expect(await listBooks(getDb(), id)).toHaveLength(3);
  });

  it("lets visitors open only disciplines without prerequisites", async () => {
    const open = (await listDisciplines(getDb())).filter((d) => d.status === "open");
    expect(open).toHaveLength(10);
    expect(open.every((d) => d.prerequisites.length === 0)).toBe(true);
  });

  it("opens the next discipline after the last lesson, and locks it again when undone", async () => {
    expect((await detail(second)).missing.map((d) => d.slug)).toEqual([first]);
    const [a, b] = (await detail(first)).lessonList;
    await markLesson(getDb(), student, a!.id);
    expect((await detail(first)).lessons).toEqual({ total: 2, completed: 1, percent: 50 });
    expect(await status(second)).toBe("locked");

    await markLesson(getDb(), student, b!.id);
    expect(await status(first)).toBe("completed");
    expect(await status(second)).toBe("open");

    await unmarkLesson(getDb(), student, a!.id);
    expect(await status(first)).toBe("open");
    expect(await status(second)).toBe("locked");
  });

  it("completes the discipline when the last lessons are marked at the same time", async () => {
    const { lessonList } = await detail(first);
    await Promise.all(lessonList.map((l) => markLesson(getDb(), student, l.id)));
    expect(await status(first)).toBe("completed");
  });

  it("refuses progress and waivers in locked disciplines", async () => {
    const [lesson] = (await detail(second)).lessonList;
    expect(await markLesson(getDb(), student, lesson!.id)).toBe("locked");
    expect(await setWaiver(getDb(), student, second, true)).toBe("locked");
    expect(await markLesson(getDb(), student, 999_999)).toBe("not_found");
    expect(await setWaiver(getDb(), student, "nope", true)).toBe("not_found");
    expect((await exportProgress(getDb(), student)).lessons).toEqual([]);
  });

  it("opens the next discipline with a waiver, which is not a completion", async () => {
    await setWaiver(getDb(), student, first, true);
    expect(await status(first)).toBe("waived");
    expect(await status(second)).toBe("open");
    expect((await exportProgress(getDb(), student)).completions).toEqual([]);
    await setWaiver(getDb(), student, first, false);
    expect(await status(second)).toBe("locked");
  });

  it("keeps the completion when the playlist grows", async () => {
    await finish(first);
    await syncLessons(getDb(), async () => videos("a", "b", "c"), {});
    expect(await detail(first)).toMatchObject({
      status: "completed",
      lessons: { total: 3, completed: 2 },
    });
  });

  it("completes the discipline when the only missing lesson goes away", async () => {
    await markLesson(getDb(), student, (await detail(first)).lessonList[0]!.id);
    await syncLessons(getDb(), async () => videos("a"), {});
    expect(await status(first)).toBe("completed");
  });

  it("never completes a discipline without lessons", async () => {
    await getDb().update(t.lesson).set({ status: "unavailable" });
    expect(await status(first)).toBe("open");
    expect((await detail(first)).lessons.percent).toBe(0);
  });

  it("keeps existing lessons when a playlist fails or comes back empty", async () => {
    const { playlistId } = (
      await getDb().select().from(t.discipline).where(eq(t.discipline.slug, first))
    )[0]!;
    const result = await syncLessons(
      getDb(),
      async (id) => {
        if (id === playlistId) throw new Error("boom");
        return id.startsWith("PLAud") ? [] : videos("a");
      },
      {},
    );
    expect(result.failed.map((f) => f.slug)).toEqual(
      expect.arrayContaining([first, "calculo-i", "calculo-ii", "calculo-iii"]),
    );
    expect(result.failed).toHaveLength(4);
    expect((await detail(first)).lessonList).toHaveLength(2);
  });

  it("applies curated data and the lesson range", async () => {
    await syncLessons(getDb(), async () => videos("a", "b", "c"), {
      [first]: { institution: "UFX", author: "Profa. Ada", lessons: { from: 2, to: 2 } },
    });
    const { lessonList } = await detail(first);
    expect(lessonList).toMatchObject([
      { externalId: "b", position: 1, institution: "UFX", author: "Profa. Ada" },
    ]);
    await expect(syncLessons(getDb(), async () => videos("a"), { typo: {} })).rejects.toThrow(
      "typo",
    );
  });

  it("accepts the curation file of the project", async () => {
    const { failed } = await syncLessons(getDb(), async () => videos("a"), await readCuration());
    expect(failed).toEqual([]);
  });

  it("erases API data after 29 days, keeping the link and the progress", async () => {
    await finish(first);
    const day = 24 * 60 * 60 * 1000;
    await purgeStaleLessons(getDb(), new Date(Date.now() + 28 * day));
    expect((await detail(first)).lessonList[0]!.title).toBe("Aula a");
    await purgeStaleLessons(getDb(), new Date(Date.now() + 30 * day));
    expect(await detail(first)).toMatchObject({
      status: "completed",
      lessonList: [
        { title: null, author: null, originalUrl: "https://www.youtube.com/watch?v=a" },
        { title: null },
      ],
    });
  });

  it("replaces demo lessons on the first real sync", async () => {
    await getDb().delete(t.lesson);
    await seedDemoLessons(getDb());
    expect((await detail(first)).lessonList).toHaveLength(3);
    expect(await oldestSync(getDb())).toBeNull();
    await syncLessons(getDb(), async () => videos("a"), {});
    expect((await detail(first)).lessonList.map((l) => l.provider)).toEqual(["youtube"]);
    expect(await oldestSync(getDb())).toBeInstanceOf(Date);
  });

  it("exports the progress and erases it with the account", async () => {
    await finish(first);
    const data = await exportProgress(getDb(), student);
    expect(data.lessons).toHaveLength(2);
    expect(data.completions).toMatchObject([{ discipline: first }]);
    await getDb().delete(t.user);
    expect(await getDb().$count(t.lessonProgress)).toBe(0);
    expect(await getDb().$count(t.disciplineCompletion)).toBe(0);
  });
});
