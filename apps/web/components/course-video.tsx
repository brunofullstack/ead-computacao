"use client";

import { useId, useState } from "react";
import { Button } from "./form";
import { Player } from "./player";

interface Props {
  name: string;
  src: string;
  originalUrl: string;
}

/** Opens a course's YouTube video or playlist inside the page, below its description. */
export function CourseVideo({ name, src, originalUrl }: Props) {
  const [open, setOpen] = useState(false);
  const playerId = useId();
  return (
    <div className="space-y-3 sm:col-span-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Button
          type="button"
          variant="secondary"
          aria-expanded={open}
          aria-controls={playerId}
          onClick={() => setOpen(!open)}
        >
          {open ? "Fechar o vídeo" : "Assistir aqui"}
        </Button>
        {!open && (
          <p className="text-sm text-muted">Abre o player do YouTube, que pode coletar dados.</p>
        )}
      </div>
      <div id={playerId} className="max-w-3xl">
        {open && <Player title={name} src={src} originalUrl={originalUrl} embeddable start />}
      </div>
    </div>
  );
}
