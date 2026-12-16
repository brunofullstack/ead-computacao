import { createDb } from "./client";
import { readCuration } from "./content/files";
import { purgeStaleLessons, syncLessons } from "./content/sync";
import { createYouTubeClient } from "./content/youtube";

const { DATABASE_URL: url, YOUTUBE_API_KEY: key } = process.env;
if (!url) throw new Error("DATABASE_URL is not set");

const db = createDb(url);
try {
  // Comes first because it must happen even when the API is unavailable.
  await purgeStaleLessons(db);
  if (!key) throw new Error("YOUTUBE_API_KEY is not set");
  const { synced, failed } = await syncLessons(
    db,
    createYouTubeClient(key).listPlaylist,
    await readCuration(),
  );
  for (const { slug, lessons } of synced) console.log(`ok      ${slug}: ${lessons} lessons`);
  for (const { slug, error } of failed) console.error(`failed  ${slug}:`, error);
  if (failed.length > 0) process.exitCode = 1;
} finally {
  await db.$client.end();
}
