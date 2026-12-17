import Link from "next/link";
import { formatDuration, lessonTitle } from "@/lib/format";
import type { ResumableLesson, StudySummary } from "@/lib/study";

interface Props {
  next: ResumableLesson | null;
  canStart: StudySummary["canStart"];
}

const SUGGESTIONS = 3;

/** The student's next step: the lesson to resume or, failing that, disciplines to begin. */
export function ContinueCard({ next, canStart }: Props) {
  if (next) {
    const href = `/disciplinas/${next.discipline.slug}/aulas/${next.id}`;
    const details = [
      next.discipline.name,
      `Aula ${next.position} de ${next.lessonCount}`,
      next.durationSeconds !== null && formatDuration(next.durationSeconds),
    ].filter(Boolean);
    return (
      <section
        aria-labelledby="continuar"
        className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-line bg-surface p-5"
      >
        <div className="min-w-0 flex-1 basis-64 space-y-1">
          <h2 id="continuar" className="mt-0 text-sm font-medium text-muted">
            Continue de onde parou
          </h2>
          <p className="text-lg font-semibold wrap-anywhere">
            <Link href={href} className="hover:underline">
              {lessonTitle(next)}
            </Link>
          </p>
          <p className="text-sm text-muted">{details.join(" · ")}</p>
        </div>
        <Link
          href={href}
          aria-hidden
          tabIndex={-1} // the title above is the same link for keyboards and screen readers
          className="button bg-brand text-on-brand hover:bg-brand-hover"
        >
          Continuar
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="proximos" className="rounded-lg border border-line bg-surface p-5">
      <h2 id="proximos" className="mt-0 text-lg">
        Próximos passos
      </h2>
      {canStart.length > 0 ? (
        <>
          <p className="mt-1 text-sm text-muted">Disciplinas que você já pode começar:</p>
          <ul className="mt-3 space-y-2">
            {canStart.slice(0, SUGGESTIONS).map((d) => (
              <li key={d.slug} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <Link href={`/disciplinas/${d.slug}`} className="link font-medium">
                  {d.name}
                </Link>
                <span className="text-sm text-muted">
                  {d.stage}ª etapa · {d.lessons} aulas
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-1">Escolha uma disciplina na grade para começar.</p>
      )}
      <p className="mt-4 text-sm">
        <Link href="/grade" className="link">
          Ver a grade completa
        </Link>
      </p>
    </section>
  );
}
