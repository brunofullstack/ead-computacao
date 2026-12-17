"use client";

import { useId, useState } from "react";
import { setYouTubeAutoload, useYouTubeAutoload } from "@/lib/youtube-consent";
import { Button } from "./form";

interface Props {
  title: string;
  /** A youtube-nocookie.com embed address, from lib/youtube. */
  src: string;
  originalUrl: string;
  embeddable: boolean;
  /** Starts playing at once, for players opened by a button that already warns about YouTube. */
  start?: boolean;
}

const focus = (element: HTMLElement | null) => element?.focus();

function withParams(src: string, autoplay: boolean) {
  const url = new URL(src);
  url.searchParams.set("autoplay", autoplay ? "1" : "0");
  url.searchParams.set("hl", "pt-BR");
  return url.toString();
}

/**
 * Nothing is requested from YouTube until the student chooses to play, unless they chose to
 * load videos automatically in this browser.
 */
export function Player({ title, src, originalUrl, embeddable, start = false }: Props) {
  const [playing, setPlaying] = useState(start);
  const [remember, setRemember] = useState(false);
  const autoload = useYouTubeAutoload();
  const rememberId = useId();

  if (embeddable && (playing || autoload)) {
    return (
      <iframe
        ref={playing ? focus : undefined} // the button that had the focus is gone
        title={title}
        src={withParams(src, playing)}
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
          <Button
            type="button"
            onClick={() => {
              if (remember) setYouTubeAutoload(true);
              setPlaying(true);
            }}
          >
            Reproduzir vídeo
          </Button>
          <p className="max-w-md text-sm">
            Ao reproduzir, seu navegador se conecta ao YouTube, que pode coletar dados conforme a
            política do Google.
          </p>
          <label htmlFor={rememberId} className="flex items-center gap-2 text-sm">
            <input
              id={rememberId}
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-5"
            />
            Carregar os vídeos sem perguntar neste navegador
          </label>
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
