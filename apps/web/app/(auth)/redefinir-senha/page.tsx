import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Criar nova senha" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/redefinir-senha">) {
  const { token } = await searchParams;
  return (
    <>
      <h1>Criar nova senha</h1>
      {typeof token === "string" ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p>
          Este link é inválido ou expirou.{" "}
          <Link href="/recuperar-senha" className="link">
            Pedir um novo link
          </Link>
        </p>
      )}
    </>
  );
}
