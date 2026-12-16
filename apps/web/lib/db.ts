import "server-only";
import { createDb, type Db } from "@ead/db";
import { getEnv } from "./env";

// Kept on globalThis so that dev reloads do not open a new pool each time.
const store = globalThis as unknown as { db?: Db };

export function getDb() {
  return (store.db ??= createDb(getEnv().DATABASE_URL));
}
