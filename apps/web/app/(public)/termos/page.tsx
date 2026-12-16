import { REQUIRED_CONSENTS } from "@ead/core";
import type { Metadata } from "next";
import { DraftNotice } from "@/components/draft-notice";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <div className="prose">
      <h1>Termos de uso</h1>
      <p>Versão de {REQUIRED_CONSENTS.terms}</p>
      <DraftNotice />
      <h2>O que a plataforma oferece</h2>
      <p>
        Organizamos aulas gratuitas publicadas por terceiros para apoiar o autoestudo. Não somos uma
        instituição de ensino superior e não emitimos diplomas.
      </p>
      <h2>Idade mínima</h2>
      <p>É preciso ter 18 anos ou mais para criar uma conta.</p>
      <h2>Conteúdo de terceiros</h2>
      <p>
        Os vídeos pertencem aos seus autores e podem sair do ar sem aviso. Ao usar a plataforma,
        você também concorda com os{" "}
        <a href="https://www.youtube.com/t/terms" className="link">
          Termos de Serviço do YouTube
        </a>
        .
      </p>
      <h2>Sua conta</h2>
      <p>Mantenha sua senha em segredo. Você pode excluir a conta quando quiser.</p>
    </div>
  );
}
