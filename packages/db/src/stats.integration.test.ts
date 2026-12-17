import { beforeEach, expect, it } from "vitest";
import { getAdminStats } from "./index";
import * as t from "./schema";
import { describeWithDb } from "./test-db";

const now = new Date("2026-06-15T15:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

describeWithDb("admin stats", (getDb) => {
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
    const [l1, l2] = await db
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

    await db.insert(t.user).values([
      { id: "a", name: "A", email: "a@example.com", emailVerified: true, createdAt: daysAgo(1) },
      { id: "b", name: "B", email: "b@example.com", createdAt: daysAgo(10) },
      { id: "c", name: "C", email: "c@example.com", emailVerified: true, createdAt: daysAgo(60) },
    ]);
    await db.insert(t.account).values([
      { id: "1", userId: "a", accountId: "a", providerId: "credential" },
      { id: "2", userId: "a", accountId: "ga", providerId: "google" },
      { id: "3", userId: "b", accountId: "gb", providerId: "google" },
      { id: "4", userId: "c", accountId: "c", providerId: "github" },
    ]);
    await db.insert(t.lessonProgress).values([
      { userId: "a", lessonId: l1!.id, completedAt: daysAgo(2) },
      { userId: "a", lessonId: l2!.id, completedAt: daysAgo(2) },
      { userId: "c", lessonId: l1!.id, completedAt: daysAgo(20) },
    ]);
    await db.insert(t.disciplineCompletion).values({ userId: "a", disciplineId: d!.id });
    await db.insert(t.disciplineWaiver).values({ userId: "b", disciplineId: d!.id });
  });

  it("counts users, sign-ins and study without personal data", async () => {
    const stats = await getAdminStats(getDb(), now);
    expect(stats.users).toEqual({ total: 3, verified: 2, last7: 1, last30: 2 });
    expect(stats.providers).toEqual([
      { provider: "credential", users: 1 },
      { provider: "github", users: 1 },
      { provider: "google", users: 2 },
    ]);
    expect(stats.signupsByDay).toEqual([
      { day: "2026-06-14", signups: 1 },
      { day: "2026-06-05", signups: 1 },
    ]);
    expect(stats.activeStudents).toEqual({ last7: 1, last30: 2 });
    expect(stats.lessons).toEqual({ total: 3, last7: 2 });
    expect(stats.disciplines).toEqual([
      { slug: "calculo", name: "Cálculo", started: 2, completed: 1, waived: 1 },
    ]);
  });
});
