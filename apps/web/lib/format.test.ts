import { expect, it } from "vitest";
import { formatDuration, formatLicense } from "./format";
import { parseId } from "./parse-id";

it.each([
  [20, "1 min"],
  [59 * 60, "59 min"],
  [3599, "1 h"],
  [3600, "1 h"],
  [3720, "1 h 2 min"],
])("formats %i seconds", (seconds, text) => {
  expect(formatDuration(seconds)).toBe(text);
});

it("never guesses an unknown license", () => {
  expect(formatLicense(null)).toBe("não informada");
});

it.each(["abc", "0", "-1", "1.5", "99999999999"])("rejects the id %s", (value) => {
  expect(parseId(value)).toBeNull();
});
