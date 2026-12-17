import { progressPercent } from "@ead/core";
import type { DisciplineSummary, NextLesson } from "@ead/db";

export function summarize(disciplines: DisciplineSummary[]) {
  const started = disciplines.filter((d) => d.status !== "completed" && d.lessons.completed > 0);
  const completed = disciplines.filter((d) => d.status === "completed").length;
  return {
    disciplines: {
      completed,
      waived: disciplines.filter((d) => d.status === "waived").length,
      total: disciplines.length,
      percent: progressPercent(completed, disciplines.length),
    },
    lessonsCompleted: disciplines.reduce((sum, d) => sum + d.lessons.completed, 0),
    inProgress: started.map(({ slug, name, lessons }) => ({ slug, name, lessons })),
    /** Open disciplines with lessons that the student has not started, in curriculum order. */
    canStart: disciplines
      .filter((d) => d.status === "open" && d.lessons.total > 0 && d.lessons.completed === 0)
      .map(({ slug, name, stage, lessons }) => ({ slug, name, stage, lessons: lessons.total })),
  };
}

export type StudySummary = ReturnType<typeof summarize>;

/** The lesson to resume, unless its discipline was locked again in the meantime. */
export function resumable(next: NextLesson | null, disciplines: DisciplineSummary[]) {
  const discipline = next && disciplines.find((d) => d.slug === next.discipline.slug);
  if (!next || !discipline || discipline.status === "locked") return null;
  return { ...next, lessonCount: discipline.lessons.total };
}

export type ResumableLesson = NonNullable<ReturnType<typeof resumable>>;
