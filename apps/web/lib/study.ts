import type { DisciplineSummary } from "@ead/db";

export function summarize(disciplines: DisciplineSummary[]) {
  const started = disciplines.filter((d) => d.status !== "completed" && d.lessons.completed > 0);
  return {
    disciplines: {
      completed: disciplines.filter((d) => d.status === "completed").length,
      waived: disciplines.filter((d) => d.status === "waived").length,
      total: disciplines.length,
    },
    lessonsCompleted: disciplines.reduce((sum, d) => sum + d.lessons.completed, 0),
    inProgress: started.map(({ slug, name, lessons }) => ({ slug, name, lessons })),
  };
}
