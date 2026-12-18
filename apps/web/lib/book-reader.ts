interface Reader {
  license: string;
  /** Where the app opens it, when not at its original address. */
  file?: string;
  pdf?: boolean;
  slow?: boolean;
}

/**
 * Free books that open inside the app, by address. Licenses and framing were checked by hand.
 * Other free books are only linked. The list also feeds the Content-Security-Policy in
 * next.config.ts.
 */
const readers: Record<string, Reader> = {
  "https://penseallen.github.io/PensePython2e/": { license: "CC BY-NC 3.0" },
  // The whole book is a single page of several megabytes.
  "https://pythonfluente.com/": { license: "CC BY-NC-ND 4.0", slow: true },
  "https://haskell.tailorfontela.com.br/": { license: "CC BY-NC-SA 3.0" },
  // MIT's site refuses to be framed, and the license allows a copy.
  "https://web.mit.edu/6.001/6.037/sicp.pdf": {
    license: "CC BY-SA 4.0",
    file: "/livros/sicp.pdf",
    pdf: true,
  },
  // No open license, so it stays on the author's own site.
  "https://www.macs.hw.ac.uk/~greg/books/gjm.lambook88.pdf": {
    license: "rascunho publicado pelo autor",
    pdf: true,
  },
};

export const readerOrigins = Object.entries(readers)
  .filter(([, reader]) => !reader.file)
  .map(([url]) => new URL(url).origin);

export function bookReader(url: string) {
  return Object.hasOwn(readers, url) ? readers[url]! : null;
}
