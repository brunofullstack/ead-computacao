export interface DisciplineNode {
  slug: string;
  /** Slugs of the direct prerequisites. */
  prerequisites: string[];
}

/**
 * - `completed`: every available lesson was finished
 * - `waived`: the student declared to already know the subject
 * - `open`: can be studied now
 * - `locked`: some direct prerequisite is neither completed nor waived
 */
export type DisciplineStatus = "completed" | "waived" | "open" | "locked";

export interface DisciplineState {
  status: DisciplineStatus;
  /** Prerequisites still needed. Only filled for locked disciplines. */
  missing: string[];
}

/** Throws when a prerequisite does not exist or the graph has a cycle. */
export function validateCurriculum(disciplines: DisciplineNode[]) {
  const bySlug = new Map(disciplines.map((d) => [d.slug, d]));
  const done = new Set<string>();

  function visit(slug: string, path: string[]) {
    if (path.includes(slug)) {
      throw new Error(`Prerequisite cycle: ${[...path, slug].join(" -> ")}`);
    }
    if (done.has(slug)) return;
    const discipline = bySlug.get(slug);
    if (!discipline) throw new Error(`Unknown prerequisite "${slug}" in ${path.at(-1)}`);
    for (const prerequisite of discipline.prerequisites) visit(prerequisite, [...path, slug]);
    done.add(slug);
  }

  for (const { slug } of disciplines) visit(slug, []);
}

/**
 * Completed and waived disciplines stay so even if a prerequisite is undone
 * later. Visitors are users with nothing completed or waived.
 */
export function disciplineState(
  discipline: DisciplineNode,
  completed: ReadonlySet<string>,
  waived: ReadonlySet<string>,
): DisciplineState {
  if (completed.has(discipline.slug)) return { status: "completed", missing: [] };
  if (waived.has(discipline.slug)) return { status: "waived", missing: [] };
  const missing = discipline.prerequisites.filter((p) => !completed.has(p) && !waived.has(p));
  return { status: missing.length > 0 ? "locked" : "open", missing };
}

/** Rounds down, so that 100 only appears when everything is done. */
export function progressPercent(completed: number, total: number) {
  return total === 0 ? 0 : Math.floor((completed / total) * 100);
}
