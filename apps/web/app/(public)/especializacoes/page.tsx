import { listSpecializations } from "@ead/db";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/lib/db";

export const metadata: Metadata = {
  title: "Especializações",
  description: "Trilhas para seguir depois da grade: web, dados, DevOps, segurança e mais.",
};

export default async function SpecializationsPage() {
  await connection();
  const specializations = await listSpecializations(getDb());
  return (
    <>
      <h1>Especializações</h1>
      <p className="mt-3 max-w-2xl">
        Trilhas de cursos externos para depois da grade principal. Não são pós-graduação e não dão
        diploma.
      </p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {specializations.map((s) => (
          <li key={s.slug} className="rounded-md border border-slate-300 p-5 dark:border-slate-700">
            <h2 className="mt-0">
              {s.courseCount > 0 ? (
                <Link href={`/especializacoes/${s.slug}`} className="link">
                  {s.name}
                </Link>
              ) : (
                s.name
              )}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {s.courseCount > 0 ? `${s.courseCount} cursos` : "Em breve"}
              {s.status === "under_construction" && " (em construção)"}
            </p>
            {s.courseCount > 0 && (
              <p className="mt-2 text-sm">{s.areas.filter((a) => a !== "e mais").join(" · ")}</p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
