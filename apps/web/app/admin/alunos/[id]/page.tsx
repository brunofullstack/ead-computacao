import { ACTIVE_DAYS, getStudent, getStudyOverview, listDisciplines } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ColumnChart } from "@/components/admin/column-chart";
import { Badge, Card, Stat, providerNames } from "@/components/admin/ui";
import { ProgressBar } from "@/components/progress-bar";
import { StatusBadge } from "@/components/status-badge";
import { getDb } from "@/lib/db";
import {
  formatAgo,
  formatDate,
  formatDateTime,
  formatDay,
  formatDuration,
  lessonTitle,
} from "@/lib/format";
import { requireAdmin } from "@/lib/session";
import { summarize } from "@/lib/study";

export const metadata: Metadata = { title: "Aluno" };

const documentNames: Record<string, string> = {
  privacy: "Política de privacidade",
  terms: "Termos de uso",
  adult_declaration: "Declaração de maioridade",
};

function When({ date, empty = "—" }: { date: Date | null; empty?: string }) {
  if (!date) return <span className="text-muted">{empty}</span>;
  return (
    <>
      <time dateTime={date.toISOString()}>{formatDateTime(date)}</time>{" "}
      <span className="text-muted">({formatAgo(date)})</span>
    </>
  );
}

export default async function StudentPage({ params }: PageProps<"/admin/alunos/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const db = getDb();
  const student = await getStudent(db, id);
  if (!student) notFound();
  const [disciplines, overview] = await Promise.all([
    listDisciplines(db, id),
    getStudyOverview(db, id),
  ]);
  const study = summarize(disciplines);
  const { user } = student;
  const touched = disciplines.filter(
    (d) => d.lessons.completed > 0 || d.status === "completed" || d.status === "waived",
  );

  return (
    <>
      <nav aria-label="Trilha">
        <Link href="/admin/alunos" className="link text-sm">
          ← Todos os alunos
        </Link>
      </nav>

      <header className="space-y-2">
        <h1 className="break-words">{user.name}</h1>
        <p className="break-all text-muted">{user.email}</p>
        <div className="flex flex-wrap gap-2">
          {user.emailVerified ? (
            <Badge tone="good">E-mail confirmado</Badge>
          ) : (
            <Badge tone="warning">E-mail não confirmado</Badge>
          )}
          {student.lessons === 0 ? (
            <Badge tone="neutral">Nunca assistiu a uma aula</Badge>
          ) : student.active ? (
            <Badge tone="info">Ativo</Badge>
          ) : (
            <Badge tone="neutral">Inativo há mais de {ACTIVE_DAYS} dias</Badge>
          )}
          {student.providers.map((p) => (
            <Badge key={p.provider} tone="neutral">
              {providerNames[p.provider] ?? p.provider}
            </Badge>
          ))}
        </div>
      </header>

      <section aria-label="Resumo do estudo">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Aulas assistidas" value={student.lessons} />
          <Stat
            label="Tempo de estudo"
            value={overview.secondsStudied > 0 ? formatDuration(overview.secondsStudied) : "0 min"}
            detail="Soma da duração das aulas"
          />
          <Stat
            label="Disciplinas concluídas"
            value={study.disciplines.completed}
            detail={`de ${study.disciplines.total} (${study.disciplines.percent}% do curso)`}
          />
          <Stat label="Já domina" value={study.disciplines.waived} detail="disciplinas" />
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <ColumnChart
            title="Aulas assistidas por semana"
            unit={["aula", "aulas"]}
            period={["semana", "semanas"]}
            description="Aulas que o aluno concluiu em cada semana."
            columns={student.lessonsPerWeek.map((w) => ({
              label: formatDay(w.day),
              fullLabel: `Semana de ${formatDay(w.day, "long")}`,
              value: w.value,
            }))}
          />
        </Card>
        <Card>
          <section aria-labelledby="conta" className="space-y-3">
            <h2 id="conta" className="mt-0 text-lg">
              Conta
            </h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-medium">Cadastro</dt>
                <dd>
                  <When date={user.createdAt} />
                </dd>
              </div>
              <div>
                <dt className="font-medium">Último acesso</dt>
                <dd>
                  <When date={student.lastSeen} empty="Sem sessão aberta" />
                </dd>
              </div>
              <div>
                <dt className="font-medium">Primeira aula</dt>
                <dd>
                  <When date={student.firstActivity} empty="Nenhuma" />
                </dd>
              </div>
              <div>
                <dt className="font-medium">Última aula</dt>
                <dd>
                  <When date={student.lastActivity} empty="Nenhuma" />
                </dd>
              </div>
              <div>
                <dt className="font-medium">Documentos aceitos</dt>
                <dd>
                  {student.consents.length === 0 ? (
                    <span className="text-muted">Nenhum</span>
                  ) : (
                    <ul>
                      {student.consents.map((c) => (
                        <li key={`${c.document}-${c.version}`}>
                          {documentNames[c.document] ?? c.document}{" "}
                          <span className="text-muted">
                            (versão {c.version}, em {formatDate(c.acceptedAt)})
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          </section>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="disciplinas" className="space-y-3">
          <h2 id="disciplinas" className="mt-0">
            Disciplinas
          </h2>
          {touched.length === 0 ? (
            <p className="text-muted">Ainda não começou nenhuma disciplina.</p>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {touched.map((d) => (
                <li key={d.slug} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link href={`/disciplinas/${d.slug}`} className="link font-medium">
                      {d.name}
                    </Link>
                    <StatusBadge status={d.status} />
                  </div>
                  {d.lessons.total > 0 && <ProgressBar lessons={d.lessons} />}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="ultimas" className="space-y-3">
          <h2 id="ultimas" className="mt-0">
            Últimas aulas
          </h2>
          {student.recentLessons.length === 0 ? (
            <p className="text-muted">Nenhuma aula assistida.</p>
          ) : (
            <ol className="divide-y divide-line rounded-lg border border-line text-sm">
              {student.recentLessons.map((l) => (
                <li key={l.id} className="space-y-0.5 p-3">
                  <Link
                    href={`/disciplinas/${l.discipline.slug}/aulas/${l.id}`}
                    className="link block"
                  >
                    {lessonTitle(l)}
                  </Link>
                  <span className="block text-muted">
                    {l.discipline.name} · {formatAgo(l.completedAt)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
