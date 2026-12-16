import { describe, expect, it } from "vitest";
import { missingConsents, requiredConsents } from "./consent";

describe("missingConsents", () => {
  it("requires every document from a new user", () => {
    expect(missingConsents([]).map((c) => c.document)).toEqual([
      "privacy",
      "terms",
      "adult_declaration",
    ]);
  });

  it("is empty once the current versions are accepted", () => {
    expect(missingConsents(requiredConsents())).toEqual([]);
  });

  it("asks again when the accepted version is outdated", () => {
    const accepted = requiredConsents().map((c) =>
      c.document === "privacy" ? { ...c, version: "2000-01-01" } : c,
    );
    expect(missingConsents(accepted).map((c) => c.document)).toEqual(["privacy"]);
  });
});
