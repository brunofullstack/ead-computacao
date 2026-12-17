import { getStudyOverview, listDisciplines } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccount, SignOut } from "@/components/account-actions";
import { ContinueCard } from "@/components/continue-card";
import { ProgressBar } from "@/components/progress-bar";
import { YouTubeAutoloadSetting } from "@/components/youtube-autoload-setting";
import { getDb } from "@/lib/db";
import { formatDuration } from "@/lib/format";
import { isAdmin, requireUser } from "@/lib/session";
import { resumable, summarize } from "@/lib/study";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-lg border border-line p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {detail && <dd className="text-sm text-muted">{detail}</dd>}
    </div>
  );
}

export default async function AccountPage() {
  const user = await requireUser();
  const db = getDb();
  const [disciplines, overview] = await Promise.all([
    listDisciplines(db, user.id),
    getStudyOverview(db, user.id),
  ]);
  const study = summarize(disciplines);
  const { completed, total, waived, percent } = study.disciplines;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1>Minha conta</h1>
        {isAdmin(user) && (
          <Link href="/admin" className="link">
            Abrir o painel administrativo
          </Link>
        )}
      </header>

      <ContinueCard next={resumable(overview.nextLesson, disciplines)} canStart={study.canStart} />

      <section aria-labelledby="progresso" className="space-y-4">
        <h2 id="progresso" className="mt-0">
          Seu progresso
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Disciplinas concluídas" value={`${completed}`} detail={`de ${total}`} />
          <Stat label="Aulas assistidas" value={`${study.lessonsCompleted}`} />
          <Stat
            label="Tempo de estudo"
            value={overview.secondsStudied > 0 ? formatDuration(overview.secondsStudied) : "0 min"}
          />
          <Stat
            label="Já domino"
            value={`${waived}`}
            detail={waived === 1 ? "disciplina" : "disciplinas"}
          />
        </dl>
        <div className="space-y-1">
          <div
            aria-hidden
            className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
          >
            <div
              className="h-full bg-green-700 dark:bg-green-500"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-sm text-muted">
            {completed} de {total} disciplinas concluídas ({percent}% do curso).{" "}
            <Link href="/grade" className="link">
              Ver a grade
            </Link>
          </p>
        </div>
      </section>

      {study.inProgress.length > 0 && (
        <section aria-labelledby="andamento">
          <h2 id="andamento" className="mt-0">
            Em andamento
          </h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {study.inProgress.map((d) => (
              <li key={d.slug} className="space-y-2 py-3">
                <Link href={`/disciplinas/${d.slug}`} className="link font-medium">
                  {d.name}
                </Link>
                <ProgressBar lessons={d.lessons} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="configuracoes" className="space-y-6 border-t border-line pt-8">
        <h2 id="configuracoes" className="mt-0">
          Configurações
        </h2>
        <div className="space-y-3">
          <h3 className="font-semibold">Cadastro</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="font-medium">Nome</dt>
            <dd>{user.name}</dd>
            <dt className="font-medium">E-mail</dt>
            <dd className="break-all">{user.email}</dd>
          </dl>
          <SignOut />
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold">Vídeos do YouTube</h3>
          <YouTubeAutoloadSetting />
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold">Seus dados</h3>
          <p>
            <a href="/api/v1/me/export" download className="link">
              Baixar meus dados (JSON)
            </a>
          </p>
        </div>
        <div className="space-y-2 rounded-lg border border-danger/40 p-4">
          <h3 className="font-semibold text-danger">Excluir conta</h3>
          <p>Sua conta e todos os seus dados serão apagados. Essa ação não pode ser desfeita.</p>
          <DeleteAccount />
        </div>
      </section>
    </div>
  );
}
