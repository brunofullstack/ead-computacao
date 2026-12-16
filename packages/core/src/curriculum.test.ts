import { describe, expect, it } from "vitest";
import { disciplineState, progressPercent, validateCurriculum } from "./curriculum";

const none = new Set<string>();

describe("validateCurriculum", () => {
  it("accepts disciplines that share a prerequisite", () => {
    expect(() =>
      validateCurriculum([
        { slug: "d", prerequisites: ["b", "c"] },
        { slug: "b", prerequisites: ["a"] },
        { slug: "c", prerequisites: ["a"] },
        { slug: "a", prerequisites: [] },
      ]),
    ).not.toThrow();
  });

  it("rejects cycles and names them", () => {
    expect(() =>
      validateCurriculum([
        { slug: "a", prerequisites: ["b"] },
        { slug: "b", prerequisites: ["a"] },
      ]),
    ).toThrow("a -> b -> a");
  });

  it("rejects self references and unknown prerequisites", () => {
    expect(() => validateCurriculum([{ slug: "a", prerequisites: ["a"] }])).toThrow("cycle");
    expect(() => validateCurriculum([{ slug: "a", prerequisites: ["x"] }])).toThrow('"x" in a');
  });
});

describe("disciplineState", () => {
  const discipline = { slug: "c", prerequisites: ["a", "b"] };

  it("is open without prerequisites", () => {
    expect(disciplineState({ slug: "a", prerequisites: [] }, none, none).status).toBe("open");
  });

  it("is locked while any prerequisite is missing, and lists it", () => {
    expect(disciplineState(discipline, new Set(["a"]), none)).toEqual({
      status: "locked",
      missing: ["b"],
    });
  });

  it("opens when prerequisites are completed or waived", () => {
    expect(disciplineState(discipline, new Set(["a"]), new Set(["b"])).status).toBe("open");
  });

  it("keeps a completed discipline even if a prerequisite is undone", () => {
    expect(disciplineState(discipline, new Set(["c"]), none).status).toBe("completed");
  });

  it("prefers completed over waived", () => {
    expect(disciplineState(discipline, new Set(["c"]), new Set(["c"])).status).toBe("completed");
  });
});

it("never shows 100% before the last lesson", () => {
  expect(progressPercent(299, 300)).toBe(99);
  expect(progressPercent(300, 300)).toBe(100);
  expect(progressPercent(0, 0)).toBe(0);
});
