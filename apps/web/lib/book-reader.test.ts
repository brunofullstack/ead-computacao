import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import books from "../../../data/books.json";
import { bookReader, readerOrigins } from "./book-reader";

const publicDir = path.join(import.meta.dirname, "../public");

it("opens only the checked books inside the app", () => {
  const online = Object.values(books).flatMap((list) => list.flatMap((b) => b.onlineUrl ?? []));
  expect(online.filter((url) => bookReader(url))).toHaveLength(5);
  expect(bookReader("https://pythonfluente.com.example.com/")).toBeNull();
  expect(readerOrigins).not.toContain("https://web.mit.edu");
});

it("has every file the books point to", () => {
  const files = Object.values(books)
    .flat()
    .flatMap((b) => [
      b.cover && `/livros/capas/${b.cover}`,
      b.onlineUrl && bookReader(b.onlineUrl)?.file,
    ])
    .filter((file) => typeof file === "string");
  expect(files.filter((file) => !existsSync(path.join(publicDir, file)))).toEqual([]);
});
