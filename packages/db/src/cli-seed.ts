import { createDb } from "./client";
import { readBooks, readCurriculum } from "./content/files";
import { seedBooks, seedCurriculum, seedDemoLessons } from "./content/seed";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const db = createDb(url);
await seedCurriculum(db, await readCurriculum());
await seedBooks(db, await readBooks());
console.log("Curriculum and books saved");
if (process.argv.includes("--demo")) {
  await seedDemoLessons(db);
  console.log("Demo lessons added to disciplines without lessons");
}
await db.$client.end();
