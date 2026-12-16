"use client";

import { useState } from "react";
import { Button } from "./form";

interface Props {
  title: string;
  videoId: string;
  originalUrl: string;
  embeddable: boolean;
}

const focus = (element: HTMLElement | null) => element?.focus();

/** Nothing is requested from YouTube until the student chooses to play. */
export function Player({ title, videoId, originalUrl, embeddable }: Props) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        ref={focus} // the button that had the focus is gone
        title={title}
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&hl=pt-BR`}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full rounded-md bg-black"
      />
    );
  }

  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-md bg-slate-900 p-6 text-center text-white sm:aspect-video [&_:focus-visible]:outline-white">
      {embeddable ? (
        <>
          <Button type="button" onClick={() => setPlaying(true)}>
            Reproduzir vídeo
          </Button>
          <p className="max-w-md text-sm">
            Ao reproduzir, seu navegador se conecta ao YouTube, que pode coletar dados conforme a
            política do Google.
          </p>
        </>
      ) : (
        <>
          <p className="max-w-md">Este vídeo só pode ser assistido no site do YouTube.</p>
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener"
            className="button bg-brand text-on-brand hover:bg-brand-hover"
          >
            Assistir no YouTube (nova aba)
          </a>
          <p className="max-w-md text-sm">Depois, volte aqui e marque a aula como concluída.</p>
        </>
      )}
    </div>
  );
}
