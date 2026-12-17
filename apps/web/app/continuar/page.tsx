import { getStudyOverview, listDisciplines } from "@ead/db";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { resumable, summarize } from "@/lib/study";

export const metadata: Metadata = { title: "Continuar", robots: { index: false } };

/**
 * A fixed address for "keep studying", used by the navigation: it goes to the lesson to resume
 * or, failing that, to the first discipline the student can start.
 */
export default async function ContinuePage() {
  const user = await requireUser();
  const db = getDb();
  const [disciplines, overview] = await Promise.all([
    listDisciplines(db, user.id),
    getStudyOverview(db, user.id),
  ]);
  const next = resumable(overview.nextLesson, disciplines);
  if (next) redirect(`/disciplinas/${next.discipline.slug}/aulas/${next.id}`);
  const [first] = summarize(disciplines).canStart;
  redirect(first ? `/disciplinas/${first.slug}` : "/grade");
}
