import { REQUIRED_CONSENTS } from "@ead/core";
import type { Metadata } from "next";
import { DraftNotice } from "@/components/draft-notice";
import { YouTubeAutoloadSetting } from "@/components/youtube-autoload-setting";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function PrivacyPage() {
  return (
    <div className="prose">
      <h1>Política de privacidade</h1>
      <p>Versão de {REQUIRED_CONSENTS.privacy}</p>
      <DraftNotice />
      <h2>Quem responde pelos dados</h2>
      <p>
        {site.dataController}. Contato: {site.privacyContact}.
      </p>
      <h2>O que coletamos e por quê</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          Nome, e-mail e senha (guardada de forma irreversível), para criar e acessar sua conta.
        </li>
        <li>
          Se você entrar com Google ou GitHub, recebemos seu nome, e-mail e identificador nesse
          serviço. Não guardamos sua foto nem credenciais de acesso ao serviço.
        </li>
        <li>Endereço IP e navegador de cada sessão, para segurança.</li>
        <li>Data e versão dos documentos que você aceitou, para comprovar o aceite.</li>
        <li>
          Aulas e disciplinas concluídas e assuntos que você declarou já dominar, para mostrar seu
          progresso e liberar disciplinas.
        </li>
      </ul>
      <p>Não mostramos anúncios.</p>
      <h2>Google Analytics</h2>
      <p>
        Usamos o Google Tag Manager e o Google Analytics para entender como o site é usado. O Google
        recebe as páginas visitadas, cliques, downloads, uso de formulários, dados do navegador e
        localização aproximada. Também pode receber, de forma codificada, e-mail, telefone e
        endereço digitados ou exibidos nas páginas.
      </p>
      <h2>Cookies</h2>
      <p>
        Usamos cookies necessários para manter você conectado e cookies do Google Analytics para
        medir o uso do site. O navegador também guarda que você já viu o aviso de privacidade, o
        tema que você escolheu, se os vídeos do YouTube podem carregar sem perguntar, o ponto onde
        você parou em cada vídeo e uma página de aviso para quando faltar conexão. Esses dados ficam
        só no seu navegador.
      </p>
      <h2>YouTube</h2>
      <p>
        A plataforma usa os YouTube API Services, e as aulas são vídeos do YouTube. Ao reproduzir um
        vídeo, seu navegador se conecta ao Google, que pode coletar dados conforme a{" "}
        <a href="https://policies.google.com/privacy" className="link">
          Política de Privacidade do Google
        </a>
        .
      </p>
      <YouTubeAutoloadSetting />
      <h2>Livros gratuitos</h2>
      <p>
        Alguns livros podem ser lidos dentro da plataforma, mas ficam no site de quem os publica. Ao
        abrir um deles, seu navegador se conecta a esse site, que pode coletar dados conforme as
        próprias regras.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Em “Minha conta”, você pode baixar seus dados e excluir a conta. A exclusão apaga todos os
        dados ligados a ela. Para outros direitos previstos na LGPD, como correção, use o contato
        acima.
      </p>
    </div>
  );
}
