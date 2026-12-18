import { expect, it } from "vitest";
import { formatAgo, formatClock, formatDay, formatDuration, formatLicense, plural } from "./format";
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

it.each([
  [0, "0:00"],
  [125.9, "2:05"],
  [3725, "1:02:05"],
])("shows %f seconds as a clock", (seconds, text) => {
  expect(formatClock(seconds)).toBe(text);
});

it("never guesses an unknown license", () => {
  expect(formatLicense(null)).toBe("não informada");
});

it.each(["abc", "0", "-1", "1.5", "99999999999"])("rejects the id %s", (value) => {
  expect(parseId(value)).toBeNull();
});

it.each([
  ["2026-06-15T15:00:00Z", "hoje"],
  ["2026-06-14T15:00:00Z", "ontem"],
  ["2026-06-05T15:00:00Z", "há 10 dias"],
  ["2026-05-01T15:00:00Z", "há 1 mês"],
  ["2026-01-01T15:00:00Z", "há 5 meses"],
  ["2024-06-01T15:00:00Z", "há 2 anos"],
])("says %s was %s", (date, text) => {
  expect(formatAgo(new Date(date), new Date("2026-06-15T16:00:00Z"))).toBe(text);
});

it("formats days and plurals in Portuguese", () => {
  expect(formatDay("2026-06-15")).toBe("15 de jun.");
  expect(plural(1, "aula", "aulas")).toBe("1 aula");
  expect(plural(1200, "aula", "aulas")).toBe("1.200 aulas");
});
