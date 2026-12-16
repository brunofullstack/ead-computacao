import { createDb } from "./client";
import { readCurriculum } from "./content/files";
import { seedCurriculum, seedDemoLessons } from "./content/seed";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const db = createDb(url);
await seedCurriculum(db, await readCurriculum());
console.log("Curriculum saved");
if (process.argv.includes("--demo")) {
  await seedDemoLessons(db);
  console.log("Demo lessons added to disciplines without lessons");
}
await db.$client.end();
