import { getAdminStats } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };

const providerNames: Record<string, string> = {
  credential: "E-mail e senha",
  google: "Google",
  github: "GitHub",
};

const number = new Intl.NumberFormat("pt-BR");

function formatDay(day: string) {
  const [year, month, date] = day.split("-");
  return `${date}/${month}/${year}`;
}

function Stat({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="rounded border border-line p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{number.format(value)}</dd>
      {note && <dd className="mt-1 text-sm text-muted">{note}</dd>}
    </div>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line">
          <tr>
            {head.map((h, i) => (
              <th key={h} scope="col" className={`py-2 pr-4 font-medium ${i ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

const cell = "py-2 pr-4 text-right tabular-nums";

export default async function AdminPage() {
  await requireAdmin();
  const stats = await getAdminStats(getDb());

  return (
    <>
      <h1>Painel</h1>
      <p className="mt-3 text-muted">
        Somente números agregados. Atualizado a cada visita a esta página.
      </p>

      <section aria-labelledby="cadastros">
        <h2 id="cadastros">Cadastros</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Contas"
            value={stats.users.total}
            note={`${number.format(stats.users.verified)} com e-mail confirmado`}
          />
          <Stat label="Novas em 7 dias" value={stats.users.last7} />
          <Stat label="Novas em 30 dias" value={stats.users.last30} />
          <Stat
            label="Estudaram em 7 dias"
            value={stats.activeStudents.last7}
            note={`${number.format(stats.activeStudents.last30)} em 30 dias`}
          />
        </dl>

        <h3 className="mt-6 font-medium">Forma de entrada</h3>
        <p className="text-sm text-muted">Uma conta pode ter mais de uma.</p>
        <Table head={["Forma", "Contas"]}>
          {stats.providers.map((p) => (
            <tr key={p.provider}>
              <td className="py-2 pr-4">{providerNames[p.provider] ?? p.provider}</td>
              <td className={cell}>{number.format(p.users)}</td>
            </tr>
          ))}
        </Table>

        <h3 className="mt-6 font-medium">Cadastros por dia, últimos 30 dias</h3>
        {stats.signupsByDay.length === 0 ? (
          <p className="mt-2 text-muted">Nenhum cadastro no período.</p>
        ) : (
          <Table head={["Dia", "Cadastros"]}>
            {stats.signupsByDay.map((d) => (
              <tr key={d.day}>
                <td className="py-2 pr-4 tabular-nums">{formatDay(d.day)}</td>
                <td className={cell}>{number.format(d.signups)}</td>
              </tr>
            ))}
          </Table>
        )}
      </section>

      <section aria-labelledby="estudo">
        <h2 id="estudo">Estudo</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Aulas assistidas" value={stats.lessons.total} />
          <Stat label="Aulas assistidas em 7 dias" value={stats.lessons.last7} />
        </dl>

        <h3 className="mt-6 font-medium">Por disciplina</h3>
        <p className="text-sm text-muted">
          Alunos que assistiram a pelo menos uma aula, que concluíram e que marcaram “Já domino este
          conteúdo”.
        </p>
        <Table head={["Disciplina", "Começaram", "Concluíram", "Já dominam"]}>
          {stats.disciplines.map((d) => (
            <tr key={d.slug}>
              <td className="py-2 pr-4">
                <Link href={`/disciplinas/${d.slug}`} className="link">
                  {d.name}
                </Link>
              </td>
              <td className={cell}>{number.format(d.started)}</td>
              <td className={cell}>{number.format(d.completed)}</td>
              <td className={cell}>{number.format(d.waived)}</td>
            </tr>
          ))}
        </Table>
      </section>
    </>
  );
}
