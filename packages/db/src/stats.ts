import { asc, countDistinct, eq, gte, sql } from "drizzle-orm";
import type { Db } from "./client";
import * as t from "./schema";

const DAY = 24 * 60 * 60 * 1000;
const count = sql<number>`count(*)::int`;

/**
 * Totals for the admin page. Only aggregates: no name or e-mail leaves here.
 * `now` is a parameter so that tests can fix the time.
 */
export async function getAdminStats(db: Db, now = new Date()) {
  const since = (days: number) => new Date(now.getTime() - days * DAY);
  // Brazilian calendar days, as the site serves Brazil.
  const day = sql<string>`to_char(${t.user.createdAt} at time zone 'America/Sao_Paulo', 'YYYY-MM-DD')`;

  const [users, providers, signupsByDay, active, lessons, disciplines] = await Promise.all([
    db
      .select({
        total: count,
        verified: sql<number>`count(*) filter (where ${t.user.emailVerified})::int`,
        last7: sql<number>`count(*) filter (where ${t.user.createdAt} >= ${since(7)})::int`,
        last30: sql<number>`count(*) filter (where ${t.user.createdAt} >= ${since(30)})::int`,
      })
      .from(t.user)
      .then(([row]) => row!),
    db
      .select({ provider: t.account.providerId, users: countDistinct(t.account.userId) })
      .from(t.account)
      .groupBy(t.account.providerId)
      .orderBy(asc(t.account.providerId)),
    db
      .select({ day, signups: count })
      .from(t.user)
      .where(gte(t.user.createdAt, since(30)))
      .groupBy(day)
      .orderBy(sql`${day} desc`),
    Promise.all(
      [7, 30].map((days) =>
        db
          .select({ users: countDistinct(t.lessonProgress.userId) })
          .from(t.lessonProgress)
          .where(gte(t.lessonProgress.completedAt, since(days)))
          .then(([row]) => row!.users),
      ),
    ),
    db
      .select({
        total: count,
        last7: sql<number>`count(*) filter (where ${t.lessonProgress.completedAt} >= ${since(7)})::int`,
      })
      .from(t.lessonProgress)
      .then(([row]) => row!),
    listDisciplineStats(db),
  ]);

  return {
    users,
    providers,
    signupsByDay,
    activeStudents: { last7: active[0]!, last30: active[1]! },
    lessons,
    disciplines,
  };
}

async function listDisciplineStats(db: Db) {
  const [disciplines, started, completed, waived] = await Promise.all([
    db
      .select({ id: t.discipline.id, slug: t.discipline.slug, name: t.discipline.name })
      .from(t.discipline)
      .orderBy(asc(t.discipline.stageNumber), asc(t.discipline.position)),
    db
      .select({ id: t.lesson.disciplineId, users: countDistinct(t.lessonProgress.userId) })
      .from(t.lessonProgress)
      .innerJoin(t.lesson, eq(t.lesson.id, t.lessonProgress.lessonId))
      .groupBy(t.lesson.disciplineId),
    db
      .select({ id: t.disciplineCompletion.disciplineId, users: count })
      .from(t.disciplineCompletion)
      .groupBy(t.disciplineCompletion.disciplineId),
    db
      .select({ id: t.disciplineWaiver.disciplineId, users: count })
      .from(t.disciplineWaiver)
      .groupBy(t.disciplineWaiver.disciplineId),
  ]);
  const byId = (rows: { id: number; users: number }[]) => new Map(rows.map((r) => [r.id, r.users]));
  const [s, c, w] = [byId(started), byId(completed), byId(waived)];
  return disciplines.map(({ id, slug, name }) => ({
    slug,
    name,
    started: s.get(id) ?? 0,
    completed: c.get(id) ?? 0,
    waived: w.get(id) ?? 0,
  }));
}

export type AdminStats = Awaited<ReturnType<typeof getAdminStats>>;
