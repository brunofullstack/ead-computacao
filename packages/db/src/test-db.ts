import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, describe } from "vitest";
import { createDb, type Db } from "./client";

const url = process.env.TEST_DATABASE_URL;
if (!url && process.env.CI) throw new Error("TEST_DATABASE_URL must be set in CI");

/** Runs a suite in its own database, removed at the end. */
export function describeWithDb(name: string, suite: (getDb: () => Db) => void) {
  describe.skipIf(!url)(name, () => {
    const database = `test_${crypto.randomUUID().replaceAll("-", "")}`;
    let admin: Db;
    let db: Db;
    beforeAll(async () => {
      admin = createDb(url!);
      await admin.execute(`create database ${database}`);
      const own = new URL(url!);
      own.pathname = database;
      db = createDb(own.toString());
      await migrate(db, {
        migrationsFolder: fileURLToPath(new URL("../migrations", import.meta.url)),
      });
    });
    afterAll(async () => {
      await db.$client.end();
      // Not "with (force)": it would kill connections that are still closing, an unhandled error.
      await admin.execute(`drop database ${database}`);
      await admin.$client.end();
    });
    suite(() => db);
  });
}
