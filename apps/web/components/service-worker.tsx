"use client";

import { useEffect } from "react";

export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Without it the site works the same, only without the offline page.
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
