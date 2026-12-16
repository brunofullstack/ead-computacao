import { getCurriculum } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { DisciplineLinks } from "@/components/discipline-links";
import { ProgressBar } from "@/components/progress-bar";
import { StatusBadge } from "@/components/status-badge";
import { getDb } from "@/lib/db";
import { getViewer } from "@/lib/session";

export const metadata: Metadata = {
  title: "Grade curricular",
  description: "As 35 disciplinas de Ciência da Computação, por etapa e com pré-requisitos.",
};

export default async function CurriculumPage() {
  const viewer = await getViewer();
  const stages = await getCurriculum(getDb(), viewer?.id);
  return (
    <>
      <h1>Grade curricular</h1>
      <p className="mt-3">
        Uma disciplina abre quando você conclui os pré-requisitos dela. Veja as ligações no{" "}
        <Link href="/mapa" className="link">
          mapa de dependências
        </Link>
        .
      </p>
      {stages.map((stage) => (
        <section key={stage.number} aria-labelledby={`etapa-${stage.number}`}>
          <h2 id={`etapa-${stage.number}`}>{stage.name}</h2>
          <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
            {stage.disciplines.map((d) => (
              <li key={d.slug} className="grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[1fr_18rem]">
                <div>
                  <h3 className="font-medium">
                    <Link href={`/disciplinas/${d.slug}`} className="link">
                      {d.name}
                    </Link>
                  </h3>
                  {d.prerequisites.length > 0 && (
                    <p className="mt-1 text-sm text-slate-700">
                      Pré-requisitos: <DisciplineLinks items={d.prerequisites} />
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <StatusBadge status={d.status} />
                  {viewer && d.lessons.total > 0 && <ProgressBar lessons={d.lessons} />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
