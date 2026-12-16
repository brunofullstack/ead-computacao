import Link from "next/link";
import { DisciplineLinks } from "./discipline-links";

interface Props {
  missing: { slug: string; name: string }[];
  signedIn: boolean;
}

export function LockedNotice({ missing, signedIn }: Props) {
  return (
    <div className="space-y-2 rounded-md border border-slate-400 bg-slate-50 dark:border-slate-600 dark:bg-slate-900 p-4">
      <p>
        <strong>Disciplina bloqueada.</strong> Para abrir, conclua antes:{" "}
        <DisciplineLinks items={missing} />.
      </p>
      {signedIn ? (
        <p>Se você já conhece o assunto, marque “Já domino este conteúdo” na página dele.</p>
      ) : (
        <p>
          <Link href="/entrar" className="link">
            Entre na sua conta
          </Link>{" "}
          para registrar o progresso e abrir novas disciplinas.
        </p>
      )}
    </div>
  );
}
