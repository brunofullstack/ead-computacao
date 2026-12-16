import { getSpecialization } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ExternalCourse } from "@/components/external-course";
import { getDb } from "@/lib/db";

type Props = PageProps<"/especializacoes/[slug]">;

const load = cache(async (slug: string) => {
  const specialization = await getSpecialization(getDb(), slug);
  if (!specialization) notFound();
  return specialization;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await load((await params).slug);
  return { title: name, description: `Cursos recomendados na especialização em ${name}.` };
}

export default async function SpecializationPage({ params }: Props) {
  const { name, status, courses } = await load((await params).slug);
  return (
    <>
      <p className="text-sm">
        <Link href="/especializacoes" className="link">
          Especializações
        </Link>
      </p>
      <h1 className="mt-2">{name}</h1>
      {status === "under_construction" && (
        <p className="mt-3">Esta trilha ainda está em construção no projeto original.</p>
      )}
      <ol className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
        {courses.map((course) => (
          <ExternalCourse key={course.id} course={course} source={course} />
        ))}
      </ol>
    </>
  );
}
