import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1>Recuperar senha</h1>
      <p>Informe seu e-mail para receber um link e criar uma nova senha.</p>
      <ForgotPasswordForm />
    </>
  );
}
