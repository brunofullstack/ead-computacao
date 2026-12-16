"use client";

import type { SubmitEvent } from "react";
import { Button, Field, StatusMessage } from "@/components/form";
import { useAuthRequest } from "@/components/use-auth-request";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const { pending, status, run } = useAuthRequest();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    void run(
      () => authClient.requestPasswordReset({ email, redirectTo: "/redefinir-senha" }),
      () => "Se houver uma conta com este e-mail, você receberá o link em instantes.",
    );
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <StatusMessage status={status} />
      <Field label="E-mail" name="email" type="email" autoComplete="email" />
      <Button pending={pending} className="w-full">
        Enviar link
      </Button>
    </form>
  );
}
