"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { applyPreferredTheme, chooseTheme, currentTheme, subscribeToTheme } from "@/lib/theme";
import { Button } from "./form";

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribeToTheme, currentTheme, () => "light") === "dark";
  // In development, React's Strict Mode clears the attribute set by the script in <head>.
  useLayoutEffect(applyPreferredTheme, []);

  return (
    <Button
      type="button"
      variant="secondary"
      className="w-11 px-0!"
      aria-label="Tema escuro"
      title="Tema escuro"
      aria-pressed={dark}
      onClick={() => chooseTheme(dark ? "light" : "dark")}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5"
      >
        {/* Chosen in CSS, because the theme is unknown on the server. */}
        <path className="dark:hidden" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.500z" />
        <g className="hidden dark:block">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.900l1.4 1.400M17.7 17.700l1.4 1.400M4.9 19.100l1.4-1.400M17.7 6.300l1.4-1.4" />
        </g>
      </svg>
    </Button>
  );
}
