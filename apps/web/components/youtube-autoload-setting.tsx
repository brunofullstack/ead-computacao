"use client";

import { setYouTubeAutoload, useYouTubeAutoload } from "@/lib/youtube-consent";
import { Button } from "./form";

/** Shows and undoes the choice to load YouTube players without asking. */
export function YouTubeAutoloadSetting() {
  const autoload = useYouTubeAutoload();
  return (
    <div className="space-y-2">
      <p>
        {autoload
          ? "Neste navegador, os vídeos do YouTube carregam sem perguntar."
          : "Neste navegador, os vídeos do YouTube só carregam depois que você pede."}
      </p>
      {autoload && (
        <Button type="button" variant="secondary" onClick={() => setYouTubeAutoload(false)}>
          Perguntar antes de carregar
        </Button>
      )}
    </div>
  );
}
