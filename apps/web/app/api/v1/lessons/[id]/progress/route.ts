import { markLesson, unmarkLesson } from "@ead/db";
import { apiError, changeProgress } from "@/lib/api";
import { getDb } from "@/lib/db";
import { parseId } from "@/lib/parse-id";

type Context = RouteContext<"/api/v1/lessons/[id]/progress">;

const handler =
  (change: typeof markLesson) =>
  async (_: Request, { params }: Context) => {
    const id = parseId((await params).id);
    if (id === null) return apiError(404, "not_found");
    return changeProgress((userId) => change(getDb(), userId, id));
  };

export const PUT = handler(markLesson);
export const DELETE = handler(unmarkLesson);
