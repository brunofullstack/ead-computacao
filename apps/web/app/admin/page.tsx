import { getAdminOverview } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { ColumnChart } from "@/components/admin/column-chart";
import { BarList, Card, Segmented, SectionTitle, Stat, providerNames } from "@/components/admin/ui";
import { getDb } from "@/lib/db";
import { formatAgo, formatDay, formatNumber } from "@/lib/format";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: { absolute: "Painel administrativo" } };

const periods = [7, 30, 90] as const;
const orders = { grade: "Ordem da grade", procura: "Mais procuradas" } as const;

const pick = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

export default async function AdminOverviewPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const params = await searchParams;
  const days = Number(pick(String(params.periodo), periods.map(String), "30"));
  const order = pick(params.disciplinas, Object.keys(orders) as (keyof typeof orders)[], "grade");
  const o = await getAdminOverview(getDb(), days);

  const href = (changes: Record<string, string>) => {
    const next = new URLSearchParams({ periodo: String(days), disciplinas: order, ...changes });
    return `/admin?${next}`;
  };
  const previousLabel = `${days} dias anteriores`;
  const columns = (rows: { day: string; value: number }[]) =>
    rows.map((r) => ({
      label: formatDay(r.day),
      fullLabel: formatDay(r.day, "long"),
      value: r.value,
    }));
  const disciplines =
    order === "procura"
      ? o.disciplines.toSorted((a, b) => b.started - a.started || b.completed - a.completed)
      : o.disciplines;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1>Visão geral</h1>
          <p className="mt-1 text-muted">
            Últimos {days} dias, comparados aos {previousLabel}.
          </p>
        </div>
        <Segmented
          label="Período"
          current={String(days)}
          options={periods.map((p) => ({ value: String(p), label: `${p} dias` }))}
          href={(value) => href({ periodo: value })}
        />
      </header>

      <section aria-label="Resumo do período">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Novos cadastros"
            value={o.signups.current}
            previous={o.signups.previous}
            previousLabel={previousLabel}
          />
          <Stat
            label="Alunos ativos"
            value={o.activeStudents.current}
            previous={o.activeStudents.previous}
            previousLabel={previousLabel}
            detail="Assistiram a pelo menos uma aula"
          />
          <Stat
            label="Aulas assistidas"
            value={o.lessons.current}
            previous={o.lessons.previous}
            previousLabel={previousLabel}
          />
          <Stat
            label="Disciplinas concluídas"
            value={o.completions.current}
            previous={o.completions.previous}
            previousLabel={previousLabel}
          />
        </dl>
      </section>

      <section aria-label="Evolução diária" className="grid gap-4 lg:grid-cols-2">
        <Card>
          <ColumnChart
            title="Cadastros por dia"
            columns={columns(o.signupsPerDay)}
            unit={["cadastro", "cadastros"]}
            period={["dia", "dias"]}
            description="Contas novas criadas em cada dia."
          />
        </Card>
        <Card>
          <ColumnChart
            title="Aulas assistidas por dia"
            columns={columns(o.lessonsPerDay)}
            unit={["aula", "aulas"]}
            period={["dia", "dias"]}
            description="Aulas que os alunos concluíram em cada dia."
          />
        </Card>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <section aria-labelledby="funil" className="space-y-4">
            <div>
              <h2 id="funil" className="mt-0 text-lg">
                Jornada dos alunos
              </h2>
              <p className="text-sm text-muted">Desde o início, em relação a todas as contas.</p>
            </div>
            <BarList
              total={o.funnel.accounts}
              items={[
                { key: "contas", label: "Criaram a conta", value: o.funnel.accounts },
                { key: "confirmadas", label: "Confirmaram o e-mail", value: o.funnel.verified },
                { key: "estudaram", label: "Assistiram a uma aula", value: o.funnel.studied },
                {
                  key: "concluiram",
                  label: "Concluíram uma disciplina",
                  value: o.funnel.completed,
                },
              ]}
            />
          </section>
        </Card>
        <Card>
          <section aria-labelledby="entrada" className="space-y-4">
            <div>
              <h2 id="entrada" className="mt-0 text-lg">
                Forma de entrada
              </h2>
              <p className="text-sm text-muted">Uma conta pode usar mais de uma.</p>
            </div>
            {o.providers.length === 0 ? (
              <p className="text-sm text-muted">Nenhuma conta ainda.</p>
            ) : (
              <BarList
                total={o.funnel.accounts}
                items={o.providers.map((p) => ({
                  key: p.provider,
                  label: providerNames[p.provider] ?? p.provider,
                  value: p.users,
                }))}
              />
            )}
          </section>
        </Card>
        <Card>
          <section aria-labelledby="recentes" className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="recentes" className="mt-0 text-lg">
                Últimos cadastros
              </h2>
              <Link href="/admin/alunos" className="link text-sm">
                Ver todos
              </Link>
            </div>
            {o.recentSignups.length === 0 ? (
              <p className="text-sm text-muted">Nenhuma conta ainda.</p>
            ) : (
              <ul className="divide-y divide-line">
                {o.recentSignups.map((u) => (
                  <li key={u.id} className="flex items-baseline justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <Link href={`/admin/alunos/${u.id}`} className="link block truncate">
                        {u.name}
                      </Link>
                      <span className="block truncate text-sm text-muted">{u.email}</span>
                    </div>
                    <span className="shrink-0 text-sm text-muted">{formatAgo(u.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Card>
      </div>

      <section aria-labelledby="disciplinas" className="space-y-3">
        <SectionTitle
          id="disciplinas"
          action={
            <Segmented
              label="Ordem das disciplinas"
              current={order}
              options={Object.entries(orders).map(([value, label]) => ({ value, label }))}
              href={(value) => href({ disciplinas: value })}
            />
          }
        >
          Disciplinas
        </SectionTitle>
        <p className="text-sm text-muted">
          Desde o início. “Começaram” conta quem assistiu a pelo menos uma aula; a conclusão é a
          parte desses alunos que concluiu a disciplina.
        </p>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Disciplina
                </th>
                {["Começaram", "Concluíram", "Já dominam"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 text-right font-medium">
                    {h}
                  </th>
                ))}
                <th scope="col" className="w-40 px-4 py-2 font-medium">
                  Conclusão
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {disciplines.map((d) => {
                const rate = d.started > 0 ? Math.round((d.completed / d.started) * 100) : null;
                return (
                  <tr key={d.slug} className="hover:bg-surface/60">
                    <td className="px-4 py-2">
                      <Link href={`/disciplinas/${d.slug}`} className="link">
                        {d.name}
                      </Link>
                      <span className="ml-2 text-xs text-muted">Etapa {d.stage}</span>
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatNumber(d.started)}</td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(d.completed)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatNumber(d.waived)}</td>
                    <td className="px-4 py-2">
                      {rate === null ? (
                        <span className="text-muted">—</span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div
                            aria-hidden
                            className="h-2 flex-1 overflow-hidden rounded-full bg-surface"
                          >
                            <div className="h-full bg-brand" style={{ width: `${rate}%` }} />
                          </div>
                          <span className="w-10 text-right tabular-nums">{rate}%</span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
