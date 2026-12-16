"use client";

import { useState } from "react";
import { authErrorMessage } from "@/lib/auth-errors";
import type { Status } from "./form";

type AuthResult = { error: { code?: string; message?: string; status?: number } | null };

/** Runs an auth request and keeps its pending and message state. */
export function useAuthRequest(initial: Status | null = null) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState(initial);

  async function run(request: () => Promise<AuthResult>, onSuccess: () => void | string) {
    setPending(true);
    setStatus(null);
    // Network failures reject instead of returning an error.
    const { error } = await request().catch((): AuthResult => ({ error: {} }));
    if (error) {
      setStatus({ kind: "error", text: authErrorMessage(error) });
    } else {
      const text = onSuccess();
      if (text) setStatus({ kind: "success", text });
    }
    setPending(false);
  }

  return { pending, status, setStatus, run };
}
