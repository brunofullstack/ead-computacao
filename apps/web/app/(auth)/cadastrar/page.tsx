import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SocialSignIn } from "@/components/social-sign-in";
import { enabledProviders } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Criar conta" };

export default async function SignUpPage() {
  if (await getSession()) redirect("/conta");
  return (
    <>
      <h1>Criar conta</h1>
      <SignUpForm />
      <p>
        Já tem conta?{" "}
        <Link href="/entrar" className="link">
          Entrar
        </Link>
      </p>
      <SocialSignIn providers={enabledProviders()} />
    </>
  );
}
