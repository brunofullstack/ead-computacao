"use client";

import { useSyncExternalStore } from "react";

/** Whether this browser loads YouTube players without asking first. Never sent to the server. */
const KEY = "youtube-autoload";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => event.key === KEY && listener();
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function read() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false; // storage blocked by the browser
  }
}

export function setYouTubeAutoload(enabled: boolean) {
  try {
    if (enabled) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Without storage the player keeps asking, which is the safe default.
  }
  listeners.forEach((listener) => listener());
}

/** False on the server and before hydration, so nothing loads before the choice is known. */
export function useYouTubeAutoload() {
  return useSyncExternalStore(subscribe, read, () => false);
}
