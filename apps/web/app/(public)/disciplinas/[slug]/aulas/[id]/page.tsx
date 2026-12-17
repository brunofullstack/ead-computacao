import { getDiscipline } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FinishLesson } from "@/components/finish-lesson";
import { LessonList } from "@/components/lesson-list";
import { LockedNotice } from "@/components/locked-notice";
import { Player } from "@/components/player";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressButton } from "@/components/progress-button";
import { SourceInfo } from "@/components/source-info";
import { getDb } from "@/lib/db";
import { lessonTitle } from "@/lib/format";
import { parseId } from "@/lib/parse-id";
import { getViewer } from "@/lib/session";
import { videoEmbedUrl } from "@/lib/youtube";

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

  const locked = discipline.status === "locked";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <header className="space-y-2">
          <p className="text-sm">
            <Link href={base} className="link">
              {discipline.name}
            </Link>{" "}
            / Aula {lesson.position} de {discipline.lessonList.length}
          </p>
          <h1 className="text-2xl wrap-anywhere">{lessonTitle(lesson)}</h1>
        </header>

        {locked ? (
          <LockedNotice missing={discipline.missing} signedIn={viewer !== null} />
        ) : (
          <>
            {lesson.provider === "demo" ? (
              <p className="rounded-md bg-surface p-6">
                Aula de demonstração, sem vídeo. As aulas reais aparecem depois da sincronização com
                o YouTube.
              </p>
            ) : (
              <Player
                key={lesson.id}
                title={lessonTitle(lesson)}
                src={videoEmbedUrl(lesson.externalId)}
                videoId={lesson.externalId}
                ended={
                  viewer && (
                    <FinishLesson
                      url={
                        lesson.completedAt === null ? `/api/v1/lessons/${lesson.id}/progress` : null
                      }
                      next={
                        next && {
                          href: `${base}/aulas/${next.id}`,
                          title: lessonTitle(next),
                        }
                      }
                    />
                  )
                }
                originalUrl={lesson.originalUrl}
                // Unknown means the data expired: the link always works.
                embeddable={lesson.embeddable ?? false}
              />
            )}
            {viewer ? (
              <>
                <div className="flex flex-wrap items-start gap-3">
                  <ProgressButton
                    key={lesson.id}
                    url={`/api/v1/lessons/${lesson.id}/progress`}
                    active={lesson.completedAt !== null}
                    labels={["Marcar como concluída", "Desmarcar conclusão"]}
                    messages={["Aula concluída.", "Conclusão desmarcada."]}
                  />
                  {lesson.completedAt !== null && next && (
                    <Link
                      href={`${base}/aulas/${next.id}`}
                      className="button bg-brand text-on-brand hover:bg-brand-hover"
                    >
                      Continuar: {lessonTitle(next)}
                    </Link>
                  )}
                </div>
                <ProgressBar lessons={discipline.lessons} />
                {discipline.status === "completed" && (
                  <p className="font-medium text-success">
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
          aria-label="Aula anterior e próxima"
          className="grid grid-cols-2 gap-3 border-y border-line py-2"
        >
          {previous && (
            <Link
              href={`${base}/aulas/${previous.id}`}
              className="group flex min-h-11 flex-col justify-center"
            >
              <span className="text-sm text-muted">
                <span aria-hidden>← </span>Aula anterior
              </span>
              <span className="text-brand underline-offset-2 wrap-anywhere group-hover:underline">
                {lessonTitle(previous)}
              </span>
            </Link>
          )}
          {next && (
            <Link
              href={`${base}/aulas/${next.id}`}
              className="group col-start-2 flex min-h-11 flex-col justify-center text-right"
            >
              <span className="text-sm text-muted">
                Próxima aula<span aria-hidden> →</span>
              </span>
              <span className="text-brand underline-offset-2 wrap-anywhere group-hover:underline">
                {lessonTitle(next)}
              </span>
            </Link>
          )}
        </nav>

        <SourceInfo source={lesson} />
      </div>

      {!locked && (
        <LessonList
          base={base}
          lessons={discipline.lessonList}
          currentId={lesson.id}
          showProgress={viewer !== null}
        />
      )}
    </div>
  );
}
