"use client";

/**
 * Where the student stopped in each video, kept in this browser only. The oldest entries are
 * dropped, so the list stays small.
 */
const KEY = "video-positions";
const LIMIT = 100;
/** Positions this close to the start or the end are not worth resuming. */
const MARGIN = 15;

type Positions = Record<string, { seconds: number; savedAt: number }>;

function load(): Positions {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return value && typeof value === "object" ? (value as Positions) : {};
  } catch {
    return {}; // blocked storage or a damaged value
  }
}

function store(positions: Positions) {
  const newest = Object.entries(positions)
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, LIMIT);
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(newest)));
  } catch {
    // Without storage the video starts from the beginning, which is harmless.
  }
}

export function readPosition(videoId: string) {
  const seconds = load()[videoId]?.seconds;
  return typeof seconds === "number" && seconds >= MARGIN ? Math.floor(seconds) : 0;
}

export function savePosition(videoId: string, seconds: number, duration: number) {
  const positions = load();
  if (seconds < MARGIN || (duration > 0 && seconds > duration - MARGIN)) {
    if (!(videoId in positions)) return;
    delete positions[videoId];
  } else {
    positions[videoId] = { seconds: Math.floor(seconds), savedAt: Date.now() };
  }
  store(positions);
}

export function forgetPosition(videoId: string) {
  const positions = load();
  if (!(videoId in positions)) return;
  delete positions[videoId];
  store(positions);
}
