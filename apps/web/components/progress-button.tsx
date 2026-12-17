"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, StatusMessage, type Status } from "./form";

export const progressErrors: Record<string, string> = {
  unauthorized: "Sua sessão terminou. Entre de novo para continuar.",
  consent_required: "Aceite os termos em “Minha conta” para continuar.",
  locked: "Esta disciplina está bloqueada.",
};

interface Props {
  url: string;
  active: boolean;
  /** Button text when inactive and active. */
  labels: [string, string];
  /** Message after activating and deactivating. */
  messages: [string, string];
  variant?: "primary" | "secondary";
}

/** Turns a progress record on (PUT) or off (DELETE) and refreshes the page data. */
export function ProgressButton({ url, active, labels, messages, variant = "primary" }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status | null>(null);

  function toggle() {
    startTransition(async () => {
      const response = await fetch(url, { method: active ? "DELETE" : "PUT" }).catch(() => null);
      if (response?.ok) {
        setStatus({ kind: "success", text: messages[active ? 1 : 0] });
        router.refresh();
        return;
      }
      const body = await response?.json().catch(() => null);
      setStatus({
        kind: "error",
        text: progressErrors[body?.error] ?? "Não foi possível salvar. Tente novamente.",
      });
    });
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant={active ? "secondary" : variant}
        pending={pending}
        onClick={toggle}
      >
        {labels[active ? 1 : 0]}
      </Button>
      <StatusMessage status={status} />
    </div>
  );
}
