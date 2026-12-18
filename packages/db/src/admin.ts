import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { Db } from "./client";
import * as t from "./schema";

// Queries for the admin pages. Days are counted on the Brazilian calendar, as the site serves Brazil.
const TIME_ZONE = "America/Sao_Paulo";
const DAY = 24 * 60 * 60 * 1000;
const total = sql<number>`count(*)::int`;

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });

/** The calendar day of an instant in Brazil, as YYYY-MM-DD. */
export function brazilDay(date: Date) {
  return dayKey.format(date);
}

function addDays(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The `count` days up to and including today's, oldest first. */
export function lastDays(count: number, now = new Date()) {
  const today = brazilDay(now);
  return Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));
}

/** The Monday that starts each of the last `count` weeks, oldest first. */
export function lastWeeks(count: number, now = new Date()) {
  const today = brazilDay(now);
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -weekday);
  return Array.from({ length: count }, (_, i) => addDays(monday, (i - count + 1) * 7));
}

// Keep in step with TIME_ZONE.
const localDay = (column: AnyPgColumn) => sql`(${column} at time zone 'America/Sao_Paulo')::date`;
const dayText = (column: AnyPgColumn) => sql<string>`to_char(${localDay(column)}, 'YYYY-MM-DD')`;
const between = (column: AnyPgColumn, from: string, to?: string) =>
  and(
    sql`${localDay(column)} >= ${from}::date`,
    to ? sql`${localDay(column)} < ${to}::date` : undefined,
  );

/** One value per day, with zeros where nothing happened. */
function fillDays(days: string[], rows: { day: string; value: number }[]) {
  const values = new Map(rows.map((r) => [r.day, r.value]));
  return days.map((day) => ({ day, value: values.get(day) ?? 0 }));
}

async function countPerDay(db: Db, column: AnyPgColumn, from: string) {
  const day = dayText(column);
  return db
    .select({ day, value: total })
    .from(column.table)
    .where(between(column, from))
    .groupBy(day);
}

async function countIn(db: Db, column: AnyPgColumn, from: string, to?: string) {
  const [row] = await db
    .select({ value: total })
    .from(column.table)
    .where(between(column, from, to));
  return row!.value;
}

async function activeIn(db: Db, from: string, to?: string) {
  const [row] = await db
    .select({ value: sql<number>`count(distinct ${t.lessonProgress.userId})::int` })
    .from(t.lessonProgress)
    .where(between(t.lessonProgress.completedAt, from, to));
  return row!.value;
}

/** Current and previous period of the same length, for comparison. */
async function compare(
  query: (from: string, to?: string) => Promise<number>,
  from: string,
  previousFrom: string,
) {
  const [current, previous] = await Promise.all([query(from), query(previousFrom, from)]);
  return { current, previous };
}

/** Everything the overview shows, for the last `days` days. Only aggregates and recent sign-ups. */
export async function getAdminOverview(db: Db, days: number, now = new Date()) {
  const period = lastDays(days, now);
  const from = period[0]!;
  const previousFrom = addDays(from, -days);
  const { lessonProgress: lp, disciplineCompletion: dc, user } = t;

  const [
    signups,
    active,
    lessons,
    completions,
    signupsPerDay,
    lessonsPerDay,
    funnel,
    providers,
    disciplines,
    recent,
  ] = await Promise.all([
    compare((a, b) => countIn(db, user.createdAt, a, b), from, previousFrom),
    compare((a, b) => activeIn(db, a, b), from, previousFrom),
    compare((a, b) => countIn(db, lp.completedAt, a, b), from, previousFrom),
    compare((a, b) => countIn(db, dc.completedAt, a, b), from, previousFrom),
    countPerDay(db, user.createdAt, from),
    countPerDay(db, lp.completedAt, from),
    db
      .select({
        accounts: total,
        verified: sql<number>`count(*) filter (where ${user.emailVerified})::int`,
        studied: sql<number>`count(*) filter (where exists (select 1 from ${lp} where ${lp.userId} = ${user.id}))::int`,
        completed: sql<number>`count(*) filter (where exists (select 1 from ${dc} where ${dc.userId} = ${user.id}))::int`,
      })
      .from(user)
      .then(([row]) => row!),
    db
      .select({
        provider: t.account.providerId,
        users: sql<number>`count(distinct ${t.account.userId})::int`,
      })
      .from(t.account)
      .groupBy(t.account.providerId)
      .orderBy(desc(sql`2`), asc(t.account.providerId)),
    listDisciplineStats(db),
    db
      .select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt })
      .from(user)
      .orderBy(desc(user.createdAt))
      .limit(5),
  ]);

  return {
    days,
    signups,
    activeStudents: active,
    lessons,
    completions,
    signupsPerDay: fillDays(period, signupsPerDay),
    lessonsPerDay: fillDays(period, lessonsPerDay),
    funnel,
    providers,
    disciplines,
    recentSignups: recent,
  };
}

async function listDisciplineStats(db: Db) {
  const [disciplines, started, completed, waived] = await Promise.all([
    db
      .select({
        id: t.discipline.id,
        slug: t.discipline.slug,
        name: t.discipline.name,
        stage: t.discipline.stageNumber,
      })
      .from(t.discipline)
      .orderBy(asc(t.discipline.stageNumber), asc(t.discipline.position)),
    db
      .select({
        id: t.lesson.disciplineId,
        users: sql<number>`count(distinct ${t.lessonProgress.userId})::int`,
      })
      .from(t.lessonProgress)
      .innerJoin(t.lesson, eq(t.lesson.id, t.lessonProgress.lessonId))
      .groupBy(t.lesson.disciplineId),
    db
      .select({ id: t.disciplineCompletion.disciplineId, users: total })
      .from(t.disciplineCompletion)
      .groupBy(t.disciplineCompletion.disciplineId),
    db
      .select({ id: t.disciplineWaiver.disciplineId, users: total })
      .from(t.disciplineWaiver)
      .groupBy(t.disciplineWaiver.disciplineId),
  ]);
  const byId = (rows: { id: number; users: number }[]) => new Map(rows.map((r) => [r.id, r.users]));
  const [s, c, w] = [byId(started), byId(completed), byId(waived)];
  return disciplines.map(({ id, slug, name, stage }) => ({
    slug,
    name,
    stage,
    started: s.get(id) ?? 0,
    completed: c.get(id) ?? 0,
    waived: w.get(id) ?? 0,
  }));
}

export const studentFilters = [
  "todos",
  "ativos",
  "inativos",
  "sem-aulas",
  "nao-confirmados",
] as const;
export const studentSorts = ["recentes", "nome", "aulas", "atividade"] as const;
export type StudentFilter = (typeof studentFilters)[number];
export type StudentSort = (typeof studentSorts)[number];

export interface StudentQuery {
  search?: string;
  filter?: StudentFilter;
  sort?: StudentSort;
  page?: number;
  pageSize?: number;
}

/** "Active" means a lesson completed in the last 30 days. */
export const ACTIVE_DAYS = 30;

/** One page of students, with their totals, filtered and sorted. */
export async function listStudents(db: Db, query: StudentQuery = {}, now = new Date()) {
  const { search = "", filter = "todos", sort = "recentes", pageSize = 25 } = query;
  const page = Math.max(1, query.page ?? 1);
  const { user, lessonProgress: lp, disciplineCompletion: dc, account } = t;

  const lessons = db
    .select({
      userId: lp.userId,
      lessons: sql<number>`count(*)::int`.as("lessons"),
      lastActivity: sql<Date>`max(${lp.completedAt})`.as("last_activity"),
    })
    .from(lp)
    .groupBy(lp.userId)
    .as("l");
  const completions = db
    .select({ userId: dc.userId, completed: sql<number>`count(*)::int`.as("completed") })
    .from(dc)
    .groupBy(dc.userId)
    .as("c");
  const providers = db
    .select({
      userId: account.userId,
      providers: sql<string[]>`array_agg(${account.providerId} order by ${account.providerId})`.as(
        "providers",
      ),
    })
    .from(account)
    .groupBy(account.userId)
    .as("p");

  const since = new Date(now.getTime() - ACTIVE_DAYS * DAY);
  const term = search.trim();
  const pattern = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const filters: Record<StudentFilter, SQL | undefined> = {
    todos: undefined,
    ativos: gte(lessons.lastActivity, since),
    inativos: and(isNotNull(lessons.lastActivity), lt(lessons.lastActivity, since)),
    "sem-aulas": isNull(lessons.lastActivity),
    "nao-confirmados": eq(user.emailVerified, false),
  };
  const where = and(
    term ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined,
    filters[filter],
  );
  const orders: Record<StudentSort, SQL[]> = {
    recentes: [desc(user.createdAt)],
    nome: [asc(sql`lower(${user.name})`)],
    aulas: [sql`${lessons.lessons} desc nulls last`, desc(user.createdAt)],
    atividade: [sql`${lessons.lastActivity} desc nulls last`, desc(user.createdAt)],
  };

  const [rows, [counted]] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        providers: providers.providers,
        lessons: sql<number>`coalesce(${lessons.lessons}, 0)::int`,
        completed: sql<number>`coalesce(${completions.completed}, 0)::int`,
        lastActivity: lessons.lastActivity,
      })
      .from(user)
      .leftJoin(lessons, eq(lessons.userId, user.id))
      .leftJoin(completions, eq(completions.userId, user.id))
      .leftJoin(providers, eq(providers.userId, user.id))
      .where(where)
      .orderBy(...orders[sort], asc(user.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ value: count() })
      .from(user)
      .leftJoin(lessons, eq(lessons.userId, user.id))
      .where(where),
  ]);

  return {
    students: rows.map((r) => ({
      ...r,
      providers: r.providers ?? [],
      // Raw aggregates come back as strings from node-postgres.
      lastActivity: r.lastActivity ? new Date(r.lastActivity) : null,
    })),
    total: counted!.value,
    page,
    pageSize,
  };
}

/** One student's account and activity. Null when there is no such user. */
export async function getStudent(db: Db, userId: string, now = new Date()) {
  const { user, lessonProgress: lp } = t;
  const [found] = await db.select().from(user).where(eq(user.id, userId));
  if (!found) return null;

  const weeks = lastWeeks(12, now);
  const week = sql<string>`to_char(date_trunc('week', ${localDay(lp.completedAt)}), 'YYYY-MM-DD')`;
  const mine = eq(lp.userId, userId);

  const [providers, consents, lastSeen, perWeek, recentLessons, totals] = await Promise.all([
    db
      .select({ provider: t.account.providerId, since: t.account.createdAt })
      .from(t.account)
      .where(eq(t.account.userId, userId))
      .orderBy(asc(t.account.createdAt)),
    db
      .select({
        document: t.consent.document,
        version: t.consent.version,
        acceptedAt: t.consent.acceptedAt,
      })
      .from(t.consent)
      .where(eq(t.consent.userId, userId))
      .orderBy(desc(t.consent.acceptedAt)),
    db
      .select({ at: sql<string | null>`max(${t.session.updatedAt})` })
      .from(t.session)
      .where(eq(t.session.userId, userId))
      .then(([row]) => (row?.at ? new Date(row.at) : null)),
    db
      .select({ day: week, value: total })
      .from(lp)
      .where(and(mine, between(lp.completedAt, weeks[0]!)))
      .groupBy(week),
    db
      .select({
        id: t.lesson.id,
        title: t.lesson.title,
        position: t.lesson.position,
        completedAt: lp.completedAt,
        discipline: { slug: t.discipline.slug, name: t.discipline.name },
      })
      .from(lp)
      .innerJoin(t.lesson, eq(t.lesson.id, lp.lessonId))
      .innerJoin(t.discipline, eq(t.discipline.id, t.lesson.disciplineId))
      .where(mine)
      .orderBy(desc(lp.completedAt), desc(t.lesson.position))
      .limit(10),
    db
      .select({
        lessons: total,
        firstActivity: sql<string | null>`min(${lp.completedAt})`,
        lastActivity: sql<string | null>`max(${lp.completedAt})`,
      })
      .from(lp)
      .where(mine)
      .then(([row]) => row!),
  ]);

  const date = (value: string | null) => (value ? new Date(value) : null);
  const lastActivity = date(totals.lastActivity);
  return {
    user: found,
    active: lastActivity !== null && now.getTime() - lastActivity.getTime() < ACTIVE_DAYS * DAY,
    providers,
    consents,
    lastSeen,
    lessons: totals.lessons,
    firstActivity: date(totals.firstActivity),
    lastActivity,
    lessonsPerWeek: fillDays(weeks, perWeek),
    recentLessons,
  };
}

export type AdminOverview = Awaited<ReturnType<typeof getAdminOverview>>;
export type StudentList = Awaited<ReturnType<typeof listStudents>>;
export type StudentDetail = NonNullable<Awaited<ReturnType<typeof getStudent>>>;
