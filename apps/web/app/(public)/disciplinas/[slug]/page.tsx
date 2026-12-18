import { getDiscipline, listBooks } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BookList } from "@/components/book-list";
import { DisciplineLinks } from "@/components/discipline-links";
import { LockedNotice } from "@/components/locked-notice";
import { Player } from "@/components/player";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressButton } from "@/components/progress-button";
import { StatusBadge } from "@/components/status-badge";
import { getDb } from "@/lib/db";
import { formatDuration, lessonTitle } from "@/lib/format";
import { getViewer } from "@/lib/session";
import { youtubeEmbedUrl } from "@/lib/youtube";

const load = cache(async (slug: string) => {
  const viewer = await getViewer();
  const discipline = await getDiscipline(getDb(), slug, viewer?.id);
  if (!discipline) notFound();
  return { viewer, discipline };
});

export async function generateMetadata({
  params,
}: PageProps<"/disciplinas/[slug]">): Promise<Metadata> {
  const { discipline } = await load((await params).slug);
  return {
    title: discipline.name,
    description: `Aulas gratuitas de ${discipline.name} em português.`,
  };
}

const unique = (values: (string | null)[]) => [...new Set(values.filter((v) => v !== null))];

export default async function DisciplinePage({ params }: PageProps<"/disciplinas/[slug]">) {
  const { viewer, discipline: d } = await load((await params).slug);
  const books = await listBooks(getDb(), d.id);
  const locked = d.status === "locked";
  const authors = unique(d.lessonList.map((l) => l.author));
  const institutions = unique(d.lessonList.map((l) => l.institution));
  // Until the lessons are synced, the whole playlist plays here, without progress.
  const fallback = d.lessonList.length === 0 ? youtubeEmbedUrl(d.sourceUrl) : null;

  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-3">
        <p className="text-sm">
          <Link href="/grade" className="link">
            Grade
          </Link>{" "}
          / {d.stage}ª etapa
        </p>
        <h1>{d.name}</h1>
        <p>
          <StatusBadge status={d.status} />
        </p>
        <p>
          {d.prerequisites.length > 0 ? (
            <>
              Pré-requisitos: <DisciplineLinks items={d.prerequisites} />
            </>
          ) : (
            "Sem pré-requisitos."
          )}
        </p>
      </header>

      {locked && <LockedNotice missing={d.missing} signedIn={viewer !== null} />}
      {viewer && d.lessons.total > 0 && <ProgressBar lessons={d.lessons} />}

      <section>
        <h2>Aulas</h2>
        {d.lessonList.length === 0 ? (
          <div className="mt-3 space-y-3">
            <p>
              As aulas desta disciplina ainda não foram carregadas, então não dá para marcar o
              progresso. Enquanto isso, assista à{" "}
              <a href={d.sourceUrl} className="link">
                playlist original
              </a>
              {fallback && !locked ? " aqui mesmo." : " no YouTube."}
            </p>
            {fallback && !locked && (
              <Player
                title={`Playlist de ${d.name}`}
                src={fallback}
                originalUrl={d.sourceUrl}
                embeddable
              />
            )}
          </div>
        ) : (
          <ol className="mt-3 divide-y divide-line border-y border-line">
            {d.lessonList.map((lesson) => (
              <li key={lesson.id} className="flex items-baseline gap-3 py-3">
                <span className="w-8 shrink-0 text-right text-muted tabular-nums">
                  {lesson.position}.
                </span>
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {locked ? (
                    lessonTitle(lesson)
                  ) : (
                    <Link href={`/disciplinas/${d.slug}/aulas/${lesson.id}`} className="link">
                      {lessonTitle(lesson)}
                    </Link>
                  )}
                  {lesson.completedAt && (
                    <span className="ml-2 text-sm font-medium text-success">Concluída</span>
                  )}
                </span>
                {lesson.durationSeconds !== null && (
                  <span className="text-sm whitespace-nowrap text-muted">
                    {formatDuration(lesson.durationSeconds)}
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      {viewer && (d.status === "open" || d.status === "waived") && (
        <section>
          <h2>Já conhece este assunto?</h2>
          <p className="mt-2 mb-3">
            Você pode abrir as disciplinas seguintes sem assistir às aulas. Esta não contará como
            concluída.
          </p>
          <ProgressButton
            url={`/api/v1/disciplines/${d.slug}/waiver`}
            active={d.status === "waived"}
            labels={["Já domino este conteúdo", "Desfazer “Já domino”"]}
            messages={[
              "Pronto! As próximas disciplinas foram atualizadas.",
              "Declaração desfeita.",
            ]}
            variant="secondary"
          />
        </section>
      )}

      {books.length > 0 && (
        <section>
          <h2>Livros</h2>
          <p className="mt-2 text-sm text-muted">
            Recomendados pela{" "}
            <a href={d.readingListUrl} className="link">
              Universidade Brasileira Livre
            </a>
            . São leituras de apoio e não contam no progresso.
          </p>
          <BookList books={books} />
        </section>
      )}

      <section>
        <h2>Fonte</h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="font-medium">Autor</dt>
          <dd>{authors.join(", ") || "não informado"}</dd>
          <dt className="font-medium">Instituição</dt>
          <dd>{institutions.join(", ") || "não informada"}</dd>
          <dt className="font-medium">Original</dt>
          <dd>
            <a href={d.sourceUrl} className="link">
              Playlist no YouTube
            </a>
          </dd>
        </dl>
      </section>
    </div>
  );
}
