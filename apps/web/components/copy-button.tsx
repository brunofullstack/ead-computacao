"use client";

import { useState } from "react";
import { Button, StatusMessage, type Status } from "./form";

interface Props {
  text: string;
  label: string;
  /** Message after copying. */
  message: string;
  variant?: "primary" | "secondary";
}

export function CopyButton({ text, label, message, variant }: Props) {
  const [status, setStatus] = useState<Status | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus({ kind: "success", text: message });
    } catch {
      // Blocked by the browser, or the page is not served over HTTPS.
      setStatus({ kind: "error", text: "Não foi possível copiar. Selecione o texto e copie." });
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" variant={variant} onClick={copy}>
        {label}
      </Button>
      <StatusMessage status={status} />
    </div>
  );
}
