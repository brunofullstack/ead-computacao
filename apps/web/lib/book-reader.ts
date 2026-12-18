/**
 * Free books that open inside the app. Each license allows non-commercial sharing and each site
 * allows framing, both checked by hand. Other free books are only linked. The list also feeds the
 * Content-Security-Policy in next.config.ts.
 */
const readers: Record<string, { license: string; slow?: boolean }> = {
  "https://penseallen.github.io": { license: "CC BY-NC 3.0" },
  // The whole book is a single page of several megabytes.
  "https://pythonfluente.com": { license: "CC BY-NC-ND 4.0", slow: true },
  "https://haskell.tailorfontela.com.br": { license: "CC BY-NC-SA 3.0" },
};

export const readerOrigins = Object.keys(readers);

export function bookReader(url: string) {
  const { origin } = new URL(url);
  return Object.hasOwn(readers, origin) ? readers[origin]! : null;
}
