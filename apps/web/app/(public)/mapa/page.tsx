import { getCurriculum } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { CurriculumMap } from "@/components/curriculum-map";
import { getDb } from "@/lib/db";
import { getViewer } from "@/lib/session";

export const metadata: Metadata = {
  title: "Mapa de dependências",
  description: "Veja de quais disciplinas cada matéria da grade depende.",
};

export default async function MapPage() {
  const viewer = await getViewer();
  const stages = await getCurriculum(getDb(), viewer?.id);
  return (
    <>
      <h1>Mapa de dependências</h1>
      <p className="mt-3 mb-6">
        As setas vão do pré-requisito para a disciplina que ele abre. Aponte para uma disciplina ou
        chegue a ela com a tecla Tab para destacar suas ligações. Prefere texto? Use a{" "}
        <Link href="/grade" className="link">
          grade em lista
        </Link>
        .
      </p>
      <CurriculumMap
        stages={stages.map(({ number, name, disciplines }) => ({
          number,
          name,
          disciplines: disciplines.map((d) => ({
            slug: d.slug,
            name: d.name,
            status: d.status,
            prerequisites: d.prerequisites.map((p) => p.slug),
          })),
        }))}
      />
    </>
  );
}
