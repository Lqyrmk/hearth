import { describe, expect, it } from "vitest";
import { projectTagClass } from "./projectTag";

describe("projectTagClass", () => {
  it("hands out the six tag colours in sidebar order", () => {
    expect([0, 1, 2, 3, 4, 5].map(projectTagClass)).toEqual([
      "text-tag-1",
      "text-tag-2",
      "text-tag-3",
      "text-tag-4",
      "text-tag-5",
      "text-tag-6",
    ]);
  });

  it("wraps around and normalises odd indexes", () => {
    expect(projectTagClass(6)).toBe("text-tag-1");
    expect(projectTagClass(13)).toBe("text-tag-2");
    expect(projectTagClass(-1)).toBe("text-tag-6");
    expect(projectTagClass(2.9)).toBe("text-tag-3");
  });
});
