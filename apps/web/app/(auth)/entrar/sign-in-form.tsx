"use client";

import { useRouter } from "next/navigation";
import type { SubmitEvent } from "react";
import { Button, Field, StatusMessage, type Status } from "@/components/form";
import { useAuthRequest } from "@/components/use-auth-request";
import { authClient } from "@/lib/auth-client";

export function SignInForm({ initialStatus }: { initialStatus: Status | null }) {
  const router = useRouter();
  const { pending, status, run } = useAuthRequest(initialStatus);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(
      () =>
        authClient.signIn.email({
          email: String(form.get("email")),
          password: String(form.get("password")),
        }),
      () => {
        router.push("/conta");
        router.refresh(); // the header, in the shared layout, shows the account menu
      },
    );
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <StatusMessage status={status} />
      <Field label="E-mail" name="email" type="email" autoComplete="email" />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" />
      <Button pending={pending} className="w-full">
        Entrar
      </Button>
    </form>
  );
}
