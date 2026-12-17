import { getStudyOverview, listDisciplines } from "@ead/db";
import Link from "next/link";
import { ContinueCard } from "@/components/continue-card";
import { StatusMessage } from "@/components/form";
import { getDb } from "@/lib/db";
import { getViewer } from "@/lib/session";
import { resumable, summarize } from "@/lib/study";

const steps = [
  ["Siga a grade", "As etapas mostram o que estudar primeiro e do que cada disciplina depende."],
  [
    "Assista às aulas",
    "Os vídeos são de universidades e professores brasileiros, sempre com crédito.",
  ],
  ["Acompanhe seu progresso", "Conclua as aulas de uma disciplina para abrir as próximas."],
] as const;

async function loadStudy(userId: string) {
  const db = getDb();
  const [disciplines, overview] = await Promise.all([
    listDisciplines(db, userId),
    getStudyOverview(db, userId),
  ]);
  return {
    next: resumable(overview.nextLesson, disciplines),
    canStart: summarize(disciplines).canStart,
  };
}

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { conta } = await searchParams;
  const viewer = await getViewer();
  const study = viewer && (await loadStudy(viewer.id));
  return (
    <div className="space-y-12">
      {conta === "excluida" && (
        <StatusMessage
          status={{ kind: "success", text: "Sua conta e seus dados foram excluídos." }}
        />
      )}
      {study && <ContinueCard next={study.next} canStart={study.canStart} />}
      <div className="max-w-2xl space-y-6">
        <h1 className="sm:text-5xl">Estude Ciência da Computação em português, de graça</h1>
        <p className="text-lg">
          35 disciplinas em 7 etapas, no seu ritmo. Baseado na grade da Universidade Brasileira
          Livre.
        </p>
        <p className="flex flex-wrap gap-3">
          <Link href="/grade" className="button bg-brand text-on-brand hover:bg-brand-hover">
            Ver a grade
          </Link>
          {!viewer && (
            <Link href="/cadastrar" className="button border border-slate-500 hover:bg-surface">
              Criar conta
            </Link>
          )}
        </p>
      </div>
      <ol className="grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
        {steps.map(([title, text]) => (
          <li key={title}>
            <h2 className="mt-0">{title}</h2>
            <p className="mt-1">{text}</p>
          </li>
        ))}
      </ol>
      <section className="border-t border-line pt-8">
        <h2 className="mt-0">Ajude a manter o projeto</h2>
        <p className="mt-1 mb-4 max-w-2xl">
          A plataforma é gratuita. Se ela ajuda nos seus estudos, considere doar qualquer valor por
          Pix.
        </p>
        <Link href="/apoie" className="button border border-slate-500 hover:bg-surface">
          Fazer uma doação
        </Link>
      </section>
    </div>
  );
}
