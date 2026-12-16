import Link from "next/link";
import { upstream } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line text-sm text-muted">
      <div className="mx-auto max-w-5xl space-y-3 px-4 py-6">
        <p>
          Grade curricular baseada em{" "}
          <a href={upstream.repository} className="link">
            ciencia-da-computacao
          </a>
          . {upstream.copyright}.{" "}
          <Link href="/licencas" className="link">
            Licença MIT
          </Link>
          .
        </p>
        <p>
          Esta plataforma não é afiliada à Universidade Brasileira Livre e não emite diplomas. Os
          vídeos pertencem aos seus autores.
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          <li>
            <Link href="/apoie" className="link">
              Apoie o projeto
            </Link>
          </li>
          <li>
            <Link href="/privacidade" className="link">
              Privacidade
            </Link>
          </li>
          <li>
            <Link href="/termos" className="link">
              Termos de uso
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
