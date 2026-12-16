import { listDisciplines } from "@ead/db";
import { apiError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import { summarize } from "@/lib/study";

export async function GET() {
  const session = await getSession();
  if (!session) return apiError(401, "unauthorized");
  return Response.json(summarize(await listDisciplines(getDb(), session.user.id)));
}
