"use client";

import { PASSWORD_MIN_LENGTH } from "@ead/core";
import { useRouter } from "next/navigation";
import type { SubmitEvent } from "react";
import { Button, Field, StatusMessage } from "@/components/form";
import { useAuthRequest } from "@/components/use-auth-request";
import { authClient } from "@/lib/auth-client";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const { pending, status, run } = useAuthRequest();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("password"));
    void run(
      () => authClient.resetPassword({ newPassword, token }),
      () => router.push("/entrar?senha=1"),
    );
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <StatusMessage status={status} />
      <Field
        label="Nova senha"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        hint={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
      />
      <Button pending={pending} className="w-full">
        Salvar nova senha
      </Button>
    </form>
  );
}
