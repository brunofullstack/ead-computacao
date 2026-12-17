"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, StatusMessage, type Status } from "./form";
import { progressErrors } from "./progress-button";

interface Props {
  /** Progress endpoint of the lesson, or null when it is already completed. */
  url: string | null;
  next?: { href: string; title: string } | null;
}

/** Offered when the video ends: complete the lesson and move on in one step. */
export function FinishLesson({ url, next }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status | null>(null);

  if (!url) {
    return next ? (
      <p className="rounded-md bg-surface p-4">
        Você chegou ao fim do vídeo.{" "}
        <Link href={next.href} className="link">
          Continuar: {next.title}
        </Link>
      </p>
    ) : null;
  }

  function finish() {
    startTransition(async () => {
      const response = await fetch(url!, { method: "PUT" }).catch(() => null);
      if (response?.ok) {
        if (next) router.push(next.href);
        // Also drops cached pages, so going back shows the lesson as completed.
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
    <div className="space-y-2 rounded-md bg-surface p-4">
      <p>Você chegou ao fim do vídeo.</p>
      <Button type="button" pending={pending} onClick={finish}>
        {next ? "Concluir e ir para a próxima aula" : "Concluir a aula"}
      </Button>
      <StatusMessage status={status} />
    </div>
  );
}
