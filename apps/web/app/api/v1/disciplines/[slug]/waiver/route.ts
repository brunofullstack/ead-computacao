import { setWaiver } from "@ead/db";
import { changeProgress } from "@/lib/api";
import { getDb } from "@/lib/db";

type Context = RouteContext<"/api/v1/disciplines/[slug]/waiver">;

const handler =
  (waived: boolean) =>
  async (_: Request, { params }: Context) => {
    const { slug } = await params;
    return changeProgress((userId) => setWaiver(getDb(), userId, slug, waived));
  };

export const PUT = handler(true);
export const DELETE = handler(false);
