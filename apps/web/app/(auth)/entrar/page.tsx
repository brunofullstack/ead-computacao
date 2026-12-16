import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Status } from "@/components/form";
import { SocialSignIn } from "@/components/social-sign-in";
import { enabledProviders } from "@/lib/auth";
import { authErrorMessage } from "@/lib/auth-errors";
import { getSession } from "@/lib/session";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: PageProps<"/entrar">) {
  if (await getSession()) redirect("/conta");
  const { error, verificado, senha } = await searchParams;

  let status: Status | null = null;
  if (typeof error === "string")
    status = { kind: "error", text: authErrorMessage({ code: error }) };
  else if (verificado)
    status = { kind: "success", text: "E-mail confirmado. Agora você pode entrar." };
  else if (senha) status = { kind: "success", text: "Senha alterada. Entre com a nova senha." };

  return (
    <>
      <h1>Entrar</h1>
      <SignInForm initialStatus={status} />
      <p>
        <Link href="/recuperar-senha" className="link">
          Esqueci minha senha
        </Link>
      </p>
      <p>
        Ainda não tem conta?{" "}
        <Link href="/cadastrar" className="link">
          Criar conta
        </Link>
      </p>
      <SocialSignIn providers={enabledProviders()} />
    </>
  );
}
