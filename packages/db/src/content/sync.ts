import { and, eq, lt, notInArray, sql } from "drizzle-orm";
import type { Db } from "../client";
import { completeFinishedStudents } from "../progress";
import * as t from "../schema";
import type { Curation } from "./files";
import type { Video } from "./youtube";

// YouTube allows 30 days without a refresh. One day of margin covers a daily schedule.
const MAX_AGE_DAYS = 29;

type ListPlaylist = (playlistId: string) => Promise<Video[]>;

/** Erases API data that was not refreshed in time. Progress and links are kept. */
export async function purgeStaleLessons(db: Db, now = new Date()) {
  const limit = new Date(now.getTime() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000);
  await db
    .update(t.lesson)
    .set({ title: null, durationSeconds: null, author: null, license: null, embeddable: null })
    .where(and(eq(t.lesson.provider, "youtube"), lt(t.lesson.syncedAt, limit)));
}

/** Refreshes every discipline. A failing playlist does not stop the others. */
export async function syncLessons(db: Db, listPlaylist: ListPlaylist, curation: Curation) {
  const disciplines = await db.select().from(t.discipline).orderBy(t.discipline.id);
  const unknown = Object.keys(curation).filter((s) => !disciplines.some((d) => d.slug === s));
  if (unknown.length > 0) throw new Error(`Unknown disciplines in curation: ${unknown.join()}`);

  const playlists = new Map<string, Promise<Video[]>>();
  const synced: { slug: string; lessons: number }[] = [];
  const failed: { slug: string; error: unknown }[] = [];

  for (const discipline of disciplines) {
    try {
      const { playlistId, slug } = discipline;
      if (!playlists.has(playlistId)) playlists.set(playlistId, listPlaylist(playlistId));
      const videos = await playlists.get(playlistId)!;
      const curated = curation[slug] ?? {};
      const { from = 1, to } = curated.lessons ?? {};
      const selected = videos.slice(from - 1, to);
      // An empty answer is more likely a mistake than a course without lessons.
      if (selected.length === 0) throw new Error("No lessons found");
      await saveLessons(db, discipline.id, selected, curated);
      synced.push({ slug, lessons: selected.length });
    } catch (error) {
      failed.push({ slug: discipline.slug, error });
    }
  }
  return { synced, failed };
}

async function saveLessons(
  db: Db,
  disciplineId: number,
  videos: Video[],
  curated: Curation[string],
) {
  const syncedAt = new Date();
  await db.transaction(async (tx) => {
    await tx
      .delete(t.lesson)
      .where(and(eq(t.lesson.disciplineId, disciplineId), eq(t.lesson.provider, "demo")));
    await tx
      .insert(t.lesson)
      .values(
        videos.map((video, index) => ({
          disciplineId,
          position: index + 1,
          provider: "youtube" as const,
          externalId: video.id,
          originalUrl: `https://www.youtube.com/watch?v=${video.id}`,
          status: "available" as const,
          title: video.title,
          durationSeconds: video.durationSeconds,
          author: curated.author ?? video.channel,
          institution: curated.institution ?? null,
          license: video.license,
          embeddable: video.embeddable,
          syncedAt,
        })),
      )
      .onConflictDoUpdate({
        target: [t.lesson.disciplineId, t.lesson.externalId],
        set: {
          position: sql`excluded.position`,
          status: sql`excluded.status`,
          title: sql`excluded.title`,
          durationSeconds: sql`excluded.duration_seconds`,
          author: sql`excluded.author`,
          institution: sql`excluded.institution`,
          license: sql`excluded.license`,
          embeddable: sql`excluded.embeddable`,
          syncedAt: sql`excluded.synced_at`,
          updatedAt: syncedAt,
        },
      });
    await tx
      .update(t.lesson)
      .set({ status: "unavailable" })
      .where(
        and(
          eq(t.lesson.disciplineId, disciplineId),
          notInArray(
            t.lesson.externalId,
            videos.map((v) => v.id),
          ),
        ),
      );
    await completeFinishedStudents(tx, disciplineId);
  });
}
