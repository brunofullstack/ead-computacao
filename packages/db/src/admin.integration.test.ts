import { beforeEach, expect, it } from "vitest";
import { getAdminOverview, getStudent, lastDays, lastWeeks, listStudents } from "./index";
import * as t from "./schema";
import { describeWithDb } from "./test-db";

// Noon in Brazil, on a Monday.
const now = new Date("2026-06-15T15:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

it("lists calendar days and weeks in Brazil", () => {
  // 01:00 UTC is still the previous day in Brazil.
  expect(lastDays(3, new Date("2026-06-15T01:00:00Z"))).toEqual([
    "2026-06-12",
    "2026-06-13",
    "2026-06-14",
  ]);
  expect(lastWeeks(2, now)).toEqual(["2026-06-08", "2026-06-15"]);
});

describeWithDb("admin queries", (getDb) => {
  let lessonIds: number[] = [];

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
    const lessons = await db
      .insert(t.lesson)
      .values(
        [1, 2].map((position) => ({
          disciplineId: d!.id,
          position,
          provider: "demo" as const,
          externalId: `x${position}`,
          originalUrl: "https://example.com",
          syncedAt: now,
        })),
      )
      .returning();
    lessonIds = lessons.map((l) => l.id);

    await db.insert(t.user).values([
      {
        id: "a",
        name: "Ana",
        email: "ana@example.com",
        emailVerified: true,
        createdAt: daysAgo(1),
      },
      { id: "b", name: "Bruno", email: "bruno@example.com", createdAt: daysAgo(10) },
      {
        id: "c",
        name: "Carla",
        email: "c_100%@example.com",
        emailVerified: true,
        createdAt: daysAgo(45),
      },
    ]);
    await db.insert(t.account).values([
      { id: "1", userId: "a", accountId: "a", providerId: "credential" },
      { id: "2", userId: "a", accountId: "ga", providerId: "google" },
      { id: "3", userId: "b", accountId: "gb", providerId: "google" },
      { id: "4", userId: "c", accountId: "c", providerId: "github" },
    ]);
    await db.insert(t.lessonProgress).values([
      { userId: "a", lessonId: lessonIds[0]!, completedAt: daysAgo(2) },
      { userId: "a", lessonId: lessonIds[1]!, completedAt: daysAgo(1) },
      { userId: "c", lessonId: lessonIds[0]!, completedAt: daysAgo(40) },
    ]);
    await db
      .insert(t.disciplineCompletion)
      .values({ userId: "a", disciplineId: d!.id, completedAt: daysAgo(1) });
    await db.insert(t.disciplineWaiver).values({ userId: "b", disciplineId: d!.id });
  });

  it("compares the period with the one before and fills empty days", async () => {
    const o = await getAdminOverview(getDb(), 30, now);
    expect(o.signups).toEqual({ current: 2, previous: 1 });
    expect(o.activeStudents).toEqual({ current: 1, previous: 1 });
    expect(o.lessons).toEqual({ current: 2, previous: 1 });
    expect(o.completions).toEqual({ current: 1, previous: 0 });
    expect(o.signupsPerDay).toHaveLength(30);
    expect(o.signupsPerDay.at(-1)).toEqual({ day: "2026-06-15", value: 0 });
    expect(o.signupsPerDay.at(-2)).toEqual({ day: "2026-06-14", value: 1 });
    expect(o.funnel).toEqual({ accounts: 3, verified: 2, studied: 2, completed: 1 });
    expect(o.providers).toEqual([
      { provider: "google", users: 2 },
      { provider: "credential", users: 1 },
      { provider: "github", users: 1 },
    ]);
    expect(o.disciplines).toEqual([
      { slug: "calculo", name: "Cálculo", stage: 1, started: 2, completed: 1, waived: 1 },
    ]);
    expect(o.recentSignups.map((u) => u.id)).toEqual(["a", "b", "c"]);
  });

  it("searches, filters, sorts and pages students", async () => {
    const ids = async (query: Parameters<typeof listStudents>[1]) =>
      (await listStudents(getDb(), query, now)).students.map((s) => s.id);

    expect(await ids({})).toEqual(["a", "b", "c"]);
    expect(await ids({ search: "BRU" })).toEqual(["b"]);
    // Wildcards in the search are taken literally.
    expect(await ids({ search: "100%" })).toEqual(["c"]);
    expect(await ids({ search: "%" })).toEqual(["c"]);
    expect(await ids({ filter: "ativos" })).toEqual(["a"]);
    expect(await ids({ filter: "inativos" })).toEqual(["c"]);
    expect(await ids({ filter: "sem-aulas" })).toEqual(["b"]);
    expect(await ids({ filter: "nao-confirmados" })).toEqual(["b"]);
    expect(await ids({ sort: "aulas" })).toEqual(["a", "c", "b"]);
    expect(await ids({ sort: "atividade" })).toEqual(["a", "c", "b"]);
    expect(await ids({ sort: "nome" })).toEqual(["a", "b", "c"]);

    const page = await listStudents(getDb(), { pageSize: 2, page: 2 }, now);
    expect(page.total).toBe(3);
    expect(page.students.map((s) => s.id)).toEqual(["c"]);

    const [ana] = (await listStudents(getDb(), { search: "ana" }, now)).students;
    expect(ana).toMatchObject({
      providers: ["credential", "google"],
      lessons: 2,
      completed: 1,
      lastActivity: daysAgo(1),
    });
  });

  it("shows one student's activity", async () => {
    expect(await getStudent(getDb(), "nobody", now)).toBeNull();

    const s = (await getStudent(getDb(), "a", now))!;
    expect(s.user.email).toBe("ana@example.com");
    expect(s.providers.map((p) => p.provider)).toEqual(["credential", "google"]);
    expect(s.lessons).toBe(2);
    expect(s.lastActivity).toEqual(daysAgo(1));
    expect(s.lessonsPerWeek).toHaveLength(12);
    // Both lessons fall in the week that started on Monday, June 8.
    expect(s.lessonsPerWeek.at(-2)).toEqual({ day: "2026-06-08", value: 2 });
    expect(s.recentLessons.map((l) => l.position)).toEqual([2, 1]);
  });
});
