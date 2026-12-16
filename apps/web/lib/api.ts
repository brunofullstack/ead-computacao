import "server-only";
import type { ProgressResult } from "@ead/db";
import { getSession, hasPendingConsents } from "./session";

export function apiError(status: number, error: string) {
  return Response.json({ error }, { status });
}

/** Runs a change on behalf of a signed-in user who accepted the current documents. */
export async function changeProgress(change: (userId: string) => Promise<ProgressResult>) {
  const session = await getSession();
  if (!session) return apiError(401, "unauthorized");
  if (await hasPendingConsents(session.user.id)) return apiError(403, "consent_required");
  const result = await change(session.user.id);
  if (result === "not_found") return apiError(404, result);
  if (result === "locked") return apiError(403, result);
  return new Response(null, { status: 204 });
}
