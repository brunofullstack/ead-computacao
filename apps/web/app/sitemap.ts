import { listDisciplines, listSpecializations } from "@ead/db";
import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

const pages = [
  "",
  "/grade",
  "/mapa",
  "/especializacoes",
  "/recursos",
  "/apoie",
  "/privacidade",
  "/termos",
  "/licencas",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [disciplines, specializations] = await Promise.all([
    listDisciplines(getDb()),
    listSpecializations(getDb()),
  ]);
  return [
    ...pages,
    ...disciplines.map((d) => `/disciplinas/${d.slug}`),
    ...specializations.filter((s) => s.courseCount > 0).map((s) => `/especializacoes/${s.slug}`),
  ].map((path) => ({ url: getEnv().BETTER_AUTH_URL + path }));
}
