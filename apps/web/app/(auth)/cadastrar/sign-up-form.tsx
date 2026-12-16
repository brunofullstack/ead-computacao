"use client";

import { PASSWORD_MIN_LENGTH, signUpSchema } from "@ead/core";
import type { SubmitEvent } from "react";
import { ConsentFields } from "@/components/consent-fields";
import { Button, Field, StatusMessage } from "@/components/form";
import { useAuthRequest } from "@/components/use-auth-request";
import { authClient } from "@/lib/auth-client";

export function SignUpForm() {
  const { pending, status, setStatus, run } = useAuthRequest();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = signUpSchema.safeParse({
      ...Object.fromEntries(data),
      acceptTerms: data.has("acceptTerms"),
      isAdult: data.has("isAdult"),
    });
    if (!input.success) {
      setStatus({ kind: "error", text: input.error.issues[0]!.message });
      return;
    }
    void run(
      () => authClient.signUp.email(input.data),
      () => {
        form.reset();
        return "Quase lá! Enviamos um link de confirmação para o seu e-mail.";
      },
    );
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <StatusMessage status={status} />
      <Field label="Nome" name="name" autoComplete="name" maxLength={100} />
      <Field label="E-mail" name="email" type="email" autoComplete="email" />
      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        hint={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
      />
      <ConsentFields />
      <Button pending={pending} className="w-full">
        Criar conta
      </Button>
    </form>
  );
}
