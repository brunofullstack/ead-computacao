"use client";

import { useId, useState } from "react";
import { Button } from "./form";

interface Props {
  title: string;
  url: string;
  license: string;
  slow?: boolean;
}

/** Nothing is requested from the book's site until the student opens it. */
export function BookReader({ title, url, license, slow }: Props) {
  const [open, setOpen] = useState(false);
  const readerId = useId();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          type="button"
          variant="secondary"
          aria-expanded={open}
          aria-controls={readerId}
          onClick={() => setOpen(!open)}
        >
          {open ? "Fechar o livro" : "Ler aqui"}
          <span className="sr-only">: {title}</span>
        </Button>
        <a href={url} target="_blank" rel="noopener" className="link">
          Abrir em nova aba<span className="sr-only">: {title}</span>
        </a>
      </div>
      <p className="text-sm text-muted">
        Licença: {license}. O livro abre do site {new URL(url).hostname}, que pode coletar dados.
        {slow && " É uma página grande e pode demorar para carregar."}
      </p>
      <div id={readerId}>
        {open && (
          <iframe
            src={url}
            title={`Livro: ${title}`}
            // Keeps the book from navigating the app away.
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            className="h-[80svh] w-full rounded-md border border-line bg-white"
          />
        )}
      </div>
    </div>
  );
}
