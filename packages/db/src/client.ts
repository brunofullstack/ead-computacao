import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export function createDb(connectionString: string) {
  const pool = new Pool({ connectionString });
  // Without a listener, losing an idle connection (a database restart) ends the process.
  pool.on("error", (error) => console.error("Idle database connection lost:", error.message));
  return drizzle(pool, { schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;
