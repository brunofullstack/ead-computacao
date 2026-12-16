"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Button } from "./form";

const KEY = "privacy-notice-seen";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function seen() {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false; // storage blocked by the browser
  }
}

function dismiss() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Without storage the notice comes back on the next page, which is harmless.
  }
  listeners.forEach((listener) => listener());
  // The focused button disappears, so move on to the content.
  document.getElementById("conteudo")?.focus({ preventScroll: true });
}

export function PrivacyNotice() {
  const hidden = useSyncExternalStore(subscribe, seen, () => true);
  if (hidden) return null;
  return (
    <section
      aria-label="Aviso de privacidade"
      className="border-b border-slate-200 bg-slate-100 text-sm"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2">
        <p>
          Usamos só cookies necessários, e as aulas usam serviços do YouTube. Ao continuar, você
          concorda com a{" "}
          <Link href="/privacidade" className="link">
            política de privacidade
          </Link>
          .
        </p>
        <Button type="button" variant="secondary" onClick={dismiss}>
          Entendi
        </Button>
      </div>
    </section>
  );
}
