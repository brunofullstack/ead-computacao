import { getDiscipline } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { LockedNotice } from "@/components/locked-notice";
import { Player } from "@/components/player";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressButton } from "@/components/progress-button";
import { SourceInfo } from "@/components/source-info";
import { getDb } from "@/lib/db";
import { lessonTitle } from "@/lib/format";
import { parseId } from "@/lib/parse-id";
import { getViewer } from "@/lib/session";

const load = cache(async (slug: string, rawId: string) => {
  const id = parseId(rawId);
  const viewer = await getViewer();
  const discipline = await getDiscipline(getDb(), slug, viewer?.id);
  const index = discipline?.lessonList.findIndex((l) => l.id === id) ?? -1;
  const lesson = discipline?.lessonList[index];
  if (!discipline || !lesson) notFound();
  return {
    viewer,
    discipline,
    lesson,
    previous: discipline.lessonList[index - 1],
    next: discipline.lessonList[index + 1],
  };
});

type Props = PageProps<"/disciplinas/[slug]/aulas/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const { discipline, lesson } = await load(slug, id);
  return { title: `${lessonTitle(lesson)} – ${discipline.name}` };
}

export default async function LessonPage({ params }: Props) {
  const { slug, id } = await params;
  const { viewer, discipline, lesson, previous, next } = await load(slug, id);
  const base = `/disciplinas/${slug}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm">
          <Link href={base} className="link">
            {discipline.name}
          </Link>{" "}
          / Aula {lesson.position} de {discipline.lessonList.length}
        </p>
        <h1 className="text-2xl wrap-anywhere">{lessonTitle(lesson)}</h1>
      </header>

      {discipline.status === "locked" ? (
        <LockedNotice missing={discipline.missing} signedIn={viewer !== null} />
      ) : (
        <>
          {lesson.provider === "demo" ? (
            <p className="rounded-md bg-slate-100 p-6">
              Aula de demonstração, sem vídeo. As aulas reais aparecem depois da sincronização com o
              YouTube.
            </p>
          ) : (
            <Player
              key={lesson.id}
              title={lessonTitle(lesson)}
              videoId={lesson.externalId}
              originalUrl={lesson.originalUrl}
              // Unknown means the data expired: the link always works.
              embeddable={lesson.embeddable ?? false}
            />
          )}
          {viewer ? (
            <>
              <ProgressButton
                key={lesson.id}
                url={`/api/v1/lessons/${lesson.id}/progress`}
                active={lesson.completedAt !== null}
                labels={["Marcar como concluída", "Desmarcar conclusão"]}
                messages={["Aula concluída.", "Conclusão desmarcada."]}
              />
              <ProgressBar lessons={discipline.lessons} />
              {discipline.status === "completed" && (
                <p className="font-medium text-green-800">
                  Você concluiu esta disciplina.{" "}
                  <Link href="/grade" className="link">
                    Escolher a próxima
                  </Link>
                </p>
              )}
            </>
          ) : (
            <p>
              <Link href="/entrar" className="link">
                Entre na sua conta
              </Link>{" "}
              para marcar aulas como concluídas.
            </p>
          )}
        </>
      )}

      <nav
        aria-label="Aulas"
        className="flex flex-wrap justify-between gap-3 border-y border-slate-200 py-2"
      >
        {previous ? (
          <Link
            href={`${base}/aulas/${previous.id}`}
            className="link inline-flex min-h-11 items-center"
          >
            Aula anterior
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`${base}/aulas/${next.id}`}
            className="link inline-flex min-h-11 items-center"
          >
            Próxima aula
          </Link>
        )}
      </nav>

      <SourceInfo source={lesson} />
    </div>
  );
}
