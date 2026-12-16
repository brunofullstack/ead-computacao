import type { Metadata } from "next";
import Image from "next/image";
import { CopyButton } from "@/components/copy-button";
import { pixCode, pixKey } from "@/lib/pix";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Apoie o projeto",
  description: `Faça uma doação por Pix, de qualquer valor, para apoiar o projeto ${site.name}.`,
};

export default function SupportPage() {
  return (
    <>
      <h1>Apoie o projeto</h1>
      <p className="mt-3 max-w-2xl">
        O {site.name} é gratuito. Se ele ajuda nos seus estudos, você pode contribuir com uma doação
        por Pix, do valor que quiser. Doar é opcional e não muda nada no seu acesso.
      </p>
      <div className="mt-8 grid items-start gap-8 sm:grid-cols-[auto_1fr]">
        {/* Always on white, because many apps cannot read an inverted code. */}
        <Image
          src="/pix.svg"
          alt="QR Code do Pix para doação"
          width={256}
          height={256}
          className="rounded-md border border-line bg-white"
        />
        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="mt-0">Por QR Code ou Pix Copia e Cola</h2>
            <p className="mt-1">
              No aplicativo do seu banco, leia o QR Code ou cole o código abaixo em “Pix Copia e
              Cola”. Depois, escolha o valor.
            </p>
            <p className="my-3 rounded-md bg-surface p-3 font-mono text-sm break-all select-all">
              {pixCode}
            </p>
            <CopyButton text={pixCode} label="Copiar código Pix" message="Código Pix copiado." />
          </section>
          <section>
            <h2 className="mt-0">Pela chave Pix</h2>
            <p className="my-3">
              CNPJ: <span className="font-mono font-medium select-all">{pixKey}</span>
            </p>
            <CopyButton
              text={pixKey.replace(/\D/g, "")}
              label="Copiar chave"
              message="Chave Pix copiada."
              variant="secondary"
            />
          </section>
          <p className="text-sm text-muted">
            Antes de confirmar, confira no aplicativo do banco se o CNPJ de quem recebe é {pixKey}.
          </p>
        </div>
      </div>
    </>
  );
}
