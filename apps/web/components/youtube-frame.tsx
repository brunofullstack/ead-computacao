"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatClock } from "@/lib/format";
import { forgetPosition, readPosition, savePosition } from "@/lib/video-positions";

const ORIGIN = "https://www.youtube-nocookie.com";
const ENDED = 0;
const PAUSED = 2;
/** Seconds between saved positions while the video plays. */
const SAVE_EVERY = 5;

interface Props {
  title: string;
  src: string;
  autoplay: boolean;
  /** Video to remember the position of. Without it, the player is not followed. */
  videoId?: string;
  /** Shown once the video ends. */
  ended?: ReactNode;
}

type PlayerMessage = {
  event?: string;
  info?: { currentTime?: number; duration?: number; playerState?: number } | number | null;
};

function parse(data: unknown): PlayerMessage | null {
  if (typeof data !== "string") return null;
  try {
    return JSON.parse(data) as PlayerMessage;
  } catch {
    return null;
  }
}

/**
 * The YouTube player. With a videoId it resumes where the student stopped and reports the end,
 * using the messages the embedded player sends with enablejsapi=1: no YouTube script runs in
 * this page. If YouTube stops sending them, the video still plays normally.
 */
export function YouTubeFrame({ title, src, autoplay, videoId, ended }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Only rendered in the browser: the player never loads before hydration.
  const [start, setStart] = useState(() => (videoId ? readPosition(videoId) : 0));
  const [resumedAt] = useState(start);
  const [finished, setFinished] = useState(false);

  const url = new URL(src);
  url.searchParams.set("autoplay", autoplay || start !== resumedAt ? "1" : "0");
  url.searchParams.set("hl", "pt-BR");
  if (videoId) {
    url.searchParams.set("enablejsapi", "1");
    if (typeof window !== "undefined") url.searchParams.set("origin", window.location.origin);
    if (start > 0) url.searchParams.set("start", String(start));
  }

  useEffect(() => {
    if (autoplay) frame.current?.focus(); // the button that had the focus is gone
  }, [autoplay]);

  useEffect(() => {
    if (!videoId) return;
    let heard = false;
    let lastSaved = -Infinity;
    let duration = 0;

    function onMessage(event: MessageEvent) {
      if (event.origin !== ORIGIN || event.source !== frame.current?.contentWindow) return;
      const message = parse(event.data);
      if (!message) return;
      heard = true;
      const info = message.info;
      const state =
        message.event === "onStateChange" && typeof info === "number"
          ? info
          : typeof info === "object"
            ? info?.playerState
            : undefined;
      if (typeof info === "object" && info) {
        if (typeof info.duration === "number") duration = info.duration;
        const time = info.currentTime;
        if (
          typeof time === "number" &&
          (state === PAUSED || Math.abs(time - lastSaved) >= SAVE_EVERY)
        ) {
          savePosition(videoId!, time, duration);
          lastSaved = time;
        }
      }
      if (state === ENDED) {
        forgetPosition(videoId!);
        setFinished(true);
      }
    }

    // The player only reports to a page that says it is listening, and may not be ready yet.
    const listen = () =>
      frame.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: videoId, channel: "widget" }),
        ORIGIN,
      );
    const retry = window.setInterval(() => (heard ? window.clearInterval(retry) : listen()), 500);
    window.addEventListener("message", onMessage);
    return () => {
      window.clearInterval(retry);
      window.removeEventListener("message", onMessage);
    };
  }, [videoId, start]);

  return (
    <div className="space-y-3">
      <iframe
        key={start} // starting over reloads the player
        ref={frame}
        title={title}
        src={url.toString()}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full rounded-md bg-black"
      />
      {start > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
          Continuando de {formatClock(start)}, onde você parou.
          <button
            type="button"
            className="link inline-flex min-h-11 items-center"
            onClick={() => {
              forgetPosition(videoId!);
              setStart(0);
              // The button disappears with the notice: keep the focus on the new player.
              requestAnimationFrame(() => frame.current?.focus());
            }}
          >
            Começar do início
          </button>
        </p>
      )}
      <div role="status">{finished && ended}</div>
    </div>
  );
}
