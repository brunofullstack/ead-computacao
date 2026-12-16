import { describe, expect, it } from "vitest";
import { signUpSchema } from "./sign-up";

const valid = {
  name: "Ada",
  email: "ada@example.com",
  password: "uma-senha-longa",
  acceptTerms: true,
  isAdult: true,
};

describe("signUpSchema", () => {
  it("accepts a complete sign-up", () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["name", "   "],
    ["email", "ada"],
    ["password", "curta"],
    ["acceptTerms", false],
    ["isAdult", undefined],
  ])("rejects an invalid %s", (field, value) => {
    const result = signUpSchema.safeParse({ ...valid, [field]: value });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual([field]);
  });
});
