import { beforeEach, expect, it } from "vitest";
import { getStudyOverview } from "./index";
import * as t from "./schema";
import { describeWithDb } from "./test-db";

const at = (minute: number) => new Date(Date.UTC(2026, 5, 15, 12, minute));

describeWithDb("study overview", (getDb) => {
  let lessons: { id: number }[];

  beforeEach(async () => {
    const db = getDb();
    await db.delete(t.user);
    await db.delete(t.lesson);
    await db.delete(t.discipline);
    await db.delete(t.stage);

    await db.insert(t.stage).values({ number: 1, name: "Etapa 1" });
    const [d] = await db
      .insert(t.discipline)
      .values({
        slug: "calculo",
        name: "Cálculo",
        stageNumber: 1,
        position: 1,
        playlistId: "p",
        sourceUrl: "https://example.com",
        readingListUrl: "https://example.com",
      })
      .returning();
    lessons = await db
      .insert(t.lesson)
      .values(
        [1, 2, 3, 4].map((position) => ({
          disciplineId: d!.id,
          position,
          title: `Aula ${position}`,
          durationSeconds: 600,
          provider: "demo" as const,
          externalId: `x${position}`,
          originalUrl: "https://example.com",
          syncedAt: at(0),
        })),
      )
      .returning({ id: t.lesson.id });
    await db.insert(t.user).values({ id: "a", name: "A", email: "a@example.com" });
  });

  const complete = (index: number, minute: number) =>
    getDb()
      .insert(t.lessonProgress)
      .values({ userId: "a", lessonId: lessons[index]!.id, completedAt: at(minute) });

  it("has nothing to resume before the first lesson", async () => {
    expect(await getStudyOverview(getDb(), "a")).toEqual({ nextLesson: null, secondsStudied: 0 });
  });

  it("resumes after the last completed lesson", async () => {
    await complete(0, 1);
    await complete(2, 2);
    const overview = await getStudyOverview(getDb(), "a");
    expect(overview.secondsStudied).toBe(1200);
    expect(overview.nextLesson).toMatchObject({
      id: lessons[3]!.id,
      position: 4,
      discipline: { slug: "calculo", name: "Cálculo" },
    });
  });

  it("goes back to a skipped lesson at the end of the discipline", async () => {
    await complete(0, 1);
    await complete(3, 2);
    const { nextLesson } = await getStudyOverview(getDb(), "a");
    expect(nextLesson?.position).toBe(2);
  });

  it("has nothing to resume once the discipline is finished", async () => {
    await Promise.all([0, 1, 2, 3].map((i) => complete(i, i)));
    expect((await getStudyOverview(getDb(), "a")).nextLesson).toBeNull();
  });
});
