import { getCurriculum } from "@ead/db";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  return Response.json({ stages: await getCurriculum(getDb(), session?.user.id) });
}
