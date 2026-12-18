import { expect, it } from "vitest";
import { bookReader } from "./book-reader";

it("opens only the checked sites inside the app", () => {
  expect(bookReader("https://pythonfluente.com/")).toMatchObject({ slow: true });
  expect(bookReader("https://penseallen.github.io/PensePython2e/")).not.toBeNull();
  expect(bookReader("https://web.mit.edu/6.001/6.037/sicp.pdf")).toBeNull();
  expect(bookReader("http://pythonfluente.com/")).toBeNull();
  expect(bookReader("https://pythonfluente.com.example.com/")).toBeNull();
});
