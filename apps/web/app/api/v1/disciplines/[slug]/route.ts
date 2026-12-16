import { getDiscipline } from "@ead/db";
import { apiError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(_: Request, { params }: RouteContext<"/api/v1/disciplines/[slug]">) {
  const session = await getSession();
  const discipline = await getDiscipline(getDb(), (await params).slug, session?.user.id);
  return discipline ? Response.json(discipline) : apiError(404, "not_found");
}
