import type { Lesson } from "@ead/db";
import Link from "next/link";
import { formatDuration, lessonTitle } from "@/lib/format";
import { ScrollToCurrent } from "./scroll-to-current";

interface Props {
  base: string;
  lessons: Pick<Lesson, "id" | "position" | "title" | "durationSeconds" | "completedAt">[];
  currentId: number;
  /** Shows which lessons are completed, for signed-in students. */
  showProgress: boolean;
}

/** The discipline's lessons beside the player: a column on wide screens, below it otherwise. */
export function LessonList({ base, lessons, currentId, showProgress }: Props) {
  const completed = lessons.filter((l) => l.completedAt !== null).length;
  return (
    <nav aria-labelledby="aulas-da-disciplina" className="space-y-2 lg:sticky lg:top-4">
      <h2 id="aulas-da-disciplina" className="mt-0 flex items-baseline justify-between text-base">
        Aulas da disciplina
        {showProgress && (
          <span className="text-sm font-normal text-muted tabular-nums">
            {completed} de {lessons.length}
          </span>
        )}
      </h2>
      <ol
        data-lesson-list
        className="relative divide-y divide-line overflow-y-auto rounded-md border border-line lg:max-h-[calc(100vh-8rem)]"
      >
        {lessons.map((lesson) => {
          const current = lesson.id === currentId;
          const done = showProgress && lesson.completedAt !== null;
          return (
            <li key={lesson.id}>
              <Link
                href={`${base}/aulas/${lesson.id}`}
                aria-current={current ? "page" : undefined}
                className="flex min-h-11 items-baseline gap-2 px-3 py-2 text-sm hover:bg-surface aria-[current]:bg-surface aria-[current]:font-semibold"
              >
                <span
                  className={`w-5 shrink-0 text-right tabular-nums ${done ? "text-success" : "text-muted"}`}
                >
                  {done ? <span aria-hidden>✓</span> : `${lesson.position}.`}
                </span>
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {lessonTitle(lesson)}
                  {done && <span className="sr-only"> (concluída)</span>}
                </span>
                {lesson.durationSeconds !== null && (
                  <span className="shrink-0 text-xs text-muted">
                    {formatDuration(lesson.durationSeconds)}
                  </span>
                )}
              </Link>
              {current && <ScrollToCurrent />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
