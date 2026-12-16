import { oldestSync } from "@ead/db";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

/** For uptime monitors: fails when lessons were not refreshed for a week. */
export async function GET() {
  const lastSync = await oldestSync(getDb());
  const stale = !lastSync || Date.now() - lastSync.getTime() > MAX_AGE;
  return Response.json({ status: stale ? "stale" : "ok", lastSync }, { status: stale ? 503 : 200 });
}
