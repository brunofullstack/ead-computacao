"use client";

import { Button } from "@/components/form";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="prose">
      <h1>Algo deu errado</h1>
      <p>Não foi possível abrir esta página agora. Seu progresso está salvo.</p>
      <Button type="button" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  );
}
