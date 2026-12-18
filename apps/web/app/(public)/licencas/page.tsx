import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { upstream } from "@/lib/site";

export const metadata: Metadata = { title: "Licenças e atribuição" };

export default async function LicensesPage() {
  const license = await readFile(path.join(process.cwd(), "../../data/UPSTREAM_LICENSE"), "utf-8");
  return (
    <div className="prose">
      <h1>Licenças e atribuição</h1>
      <p>
        A grade curricular vem do projeto{" "}
        <a href={upstream.repository} className="link">
          ciencia-da-computacao
        </a>
        , da Universidade Brasileira Livre, sob a licença abaixo. Ela cobre a grade e os textos do
        projeto, não os vídeos e os livros, que pertencem aos seus autores, nem as capas, que
        pertencem às editoras.
      </p>
      <pre lang="en" className="rounded-md bg-surface p-4 text-sm whitespace-pre-wrap">
        {license}
      </pre>
    </div>
  );
}
