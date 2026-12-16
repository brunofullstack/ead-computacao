export type Theme = "light" | "dark";

const KEY = "theme";
const DARK = "(prefers-color-scheme: dark)";
// The browser bar, in the same colour as the page (--color-canvas).
export const themeColors: Record<Theme, string> = { light: "#ffffff", dark: "#020617" };

/** Runs in <head>, before the first paint, so that the page never flashes the wrong theme. */
export const themeScript = `(function () {
  var theme;
  try { theme = localStorage.getItem("${KEY}"); } catch (e) {}
  if (theme !== "light" && theme !== "dark") theme = matchMedia("${DARK}").matches ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  var meta = document.createElement("meta");
  meta.name = "theme-color";
  meta.content = ${JSON.stringify(themeColors)}[theme];
  document.head.append(meta);
})()`;

const systemTheme = (): Theme => (matchMedia(DARK).matches ? "dark" : "light");

/** The student's choice or, without one, the system's. */
function preferredTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // storage blocked by the browser
  }
  return systemTheme();
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColors[theme]);
}

export const applyPreferredTheme = () => apply(preferredTheme());

export const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

const listeners = new Set<() => void>();

export function chooseTheme(theme: Theme) {
  apply(theme);
  try {
    // Choosing the system's own theme means following the system again.
    if (theme === systemTheme()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme);
  } catch {
    // Without storage the choice lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

/** Also follows changes made in the system and in other tabs. */
export function subscribeToTheme(listener: () => void) {
  const update = () => {
    applyPreferredTheme();
    listener();
  };
  const media = matchMedia(DARK);
  listeners.add(listener);
  media.addEventListener("change", update);
  window.addEventListener("storage", update);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", update);
    window.removeEventListener("storage", update);
  };
}
