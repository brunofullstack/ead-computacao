import { listDisciplines } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteAccount, SignOut } from "@/components/account-actions";
import { ProgressBar } from "@/components/progress-bar";
import { getDb } from "@/lib/db";
import { isAdmin, requireUser } from "@/lib/session";
import { summarize } from "@/lib/study";

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser();
  const study = summarize(await listDisciplines(getDb(), user.id));
  return (
    <div className="prose">
      <h1>Minha conta</h1>
      {isAdmin(user) && (
        <p>
          <Link href="/admin" className="link">
            Abrir o painel administrativo
          </Link>
        </p>
      )}
      <h2>Seu progresso</h2>
      <p>
        {study.disciplines.completed} de {study.disciplines.total} disciplinas concluídas e{" "}
        {study.lessonsCompleted} aulas assistidas.{" "}
        <Link href="/grade" className="link">
          Ver a grade
        </Link>
      </p>
      {study.inProgress.length > 0 && (
        <ul className="space-y-3">
          {study.inProgress.map((d) => (
            <li key={d.slug}>
              <Link href={`/disciplinas/${d.slug}`} className="link">
                {d.name}
              </Link>
              <ProgressBar lessons={d.lessons} />
            </li>
          ))}
        </ul>
      )}
      <h2>Cadastro</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="font-medium">Nome</dt>
        <dd>{user.name}</dd>
        <dt className="font-medium">E-mail</dt>
        <dd className="break-all">{user.email}</dd>
      </dl>
      <SignOut />
      <h2>Seus dados</h2>
      <p>
        <a href="/api/v1/me/export" download className="link">
          Baixar meus dados (JSON)
        </a>
      </p>
      <h2>Excluir conta</h2>
      <p>Sua conta e todos os seus dados serão apagados. Essa ação não pode ser desfeita.</p>
      <DeleteAccount />
    </div>
  );
}
