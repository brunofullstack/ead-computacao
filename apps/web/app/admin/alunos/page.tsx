import {
  ACTIVE_DAYS,
  listStudents,
  studentFilters,
  studentSorts,
  type StudentFilter,
  type StudentSort,
} from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge, providerNames } from "@/components/admin/ui";
import { getDb } from "@/lib/db";
import { formatAgo, formatDate, formatNumber, plural } from "@/lib/format";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Alunos" };

const filterLabels: Record<StudentFilter, string> = {
  todos: "Todos",
  ativos: `Ativos (aula nos últimos ${ACTIVE_DAYS} dias)`,
  inativos: `Inativos há mais de ${ACTIVE_DAYS} dias`,
  "sem-aulas": "Nunca assistiram a uma aula",
  "nao-confirmados": "E-mail não confirmado",
};

const sortLabels: Record<StudentSort, string> = {
  recentes: "Cadastro mais recente",
  nome: "Nome",
  aulas: "Mais aulas assistidas",
  atividade: "Atividade mais recente",
};

const field =
  "min-h-11 rounded-md border border-line bg-canvas px-3 text-ink focus-visible:outline-2";

export default async function StudentsPage({ searchParams }: PageProps<"/admin/alunos">) {
  await requireAdmin();
  const params = await searchParams;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const search = text(params.busca).slice(0, 100);
  const filter = (studentFilters as readonly string[]).includes(text(params.filtro))
    ? (text(params.filtro) as StudentFilter)
    : "todos";
  const sort = (studentSorts as readonly string[]).includes(text(params.ordem))
    ? (text(params.ordem) as StudentSort)
    : "recentes";
  const page = Math.max(1, Number.parseInt(text(params.pagina), 10) || 1);

  const result = await listStudents(getDb(), { search, filter, sort, page });
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const filtered = search !== "" || filter !== "todos";
  const pageHref = (n: number) => {
    const next = new URLSearchParams();
    if (search) next.set("busca", search);
    if (filter !== "todos") next.set("filtro", filter);
    if (sort !== "recentes") next.set("ordem", sort);
    if (n > 1) next.set("pagina", String(n));
    const query = next.toString();
    return `/admin/alunos${query ? `?${query}` : ""}`;
  };

  return (
    <>
      <header>
        <h1>Alunos</h1>
        <p className="mt-1 text-muted">
          Dados pessoais: use só para dar suporte e melhorar o curso, e não os copie para fora do
          painel.
        </p>
      </header>

      <form
        role="search"
        aria-label="Buscar alunos"
        className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end"
      >
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Nome ou e-mail</span>
          <input
            type="search"
            name="busca"
            defaultValue={search}
            placeholder="Buscar…"
            className={field}
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Mostrar</span>
          <select name="filtro" defaultValue={filter} className={field}>
            {studentFilters.map((f) => (
              <option key={f} value={f}>
                {filterLabels[f]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Ordenar por</span>
          <select name="ordem" defaultValue={sort} className={field}>
            {studentSorts.map((s) => (
              <option key={s} value={s}>
                {sortLabels[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button bg-brand text-on-brand hover:bg-brand-hover">
          Aplicar
        </button>
      </form>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p role="status" className="font-medium">
          {result.total === 0
            ? "Nenhum aluno encontrado."
            : plural(result.total, "aluno encontrado", "alunos encontrados")}
        </p>
        {filtered && (
          <Link href="/admin/alunos" className="link text-sm">
            Limpar a busca
          </Link>
        )}
      </div>

      {result.students.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Aluno
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Cadastro
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Entrada
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Aulas
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Disciplinas concluídas
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Última aula
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.students.map((s) => (
                <tr key={s.id} className="hover:bg-surface/60">
                  <td className="max-w-72 px-4 py-2">
                    <Link
                      href={`/admin/alunos/${s.id}`}
                      className="link block truncate font-medium"
                    >
                      {s.name}
                    </Link>
                    <span className="flex items-center gap-2">
                      <span className="truncate text-muted">{s.email}</span>
                      {!s.emailVerified && <Badge tone="warning">Não confirmado</Badge>}
                    </span>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">{formatDate(s.createdAt)}</td>
                  <td className="px-4 py-2">
                    <span className="flex flex-wrap gap-1">
                      {s.providers.map((p) => (
                        <Badge key={p} tone="neutral">
                          {providerNames[p] ?? p}
                        </Badge>
                      ))}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatNumber(s.lessons)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatNumber(s.completed)}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {s.lastActivity ? (
                      <time
                        dateTime={s.lastActivity.toISOString()}
                        title={formatDate(s.lastActivity)}
                      >
                        {formatAgo(s.lastActivity)}
                      </time>
                    ) : (
                      <span className="text-muted">Nunca</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Páginas" className="flex items-center justify-between gap-4 text-sm">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="link">
              ← Anterior
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Página {page} de {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="link">
              Próxima →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
