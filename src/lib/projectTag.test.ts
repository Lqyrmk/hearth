import { describe, expect, it } from "vitest";
import { PROJECT_COLORS } from "@/domain/projectColor";
import type { ProjectColor } from "@/domain/types";
import { projectSwatchClass, projectTagClass } from "./projectTag";

describe("project tag classes", () => {
  it("maps every stored color token to its bookmark and swatch class", () => {
    expect(PROJECT_COLORS.map(projectTagClass)).toEqual([
      "text-tag-1",
      "text-tag-2",
      "text-tag-3",
      "text-tag-4",
      "text-tag-5",
      "text-tag-6",
    ]);
    expect(PROJECT_COLORS.map(projectSwatchClass)).toEqual([
      "bg-tag-1",
      "bg-tag-2",
      "bg-tag-3",
      "bg-tag-4",
      "bg-tag-5",
      "bg-tag-6",
    ]);
  });

  it("falls back to the first color for an unexpected token", () => {
    expect(projectTagClass("tag-9" as ProjectColor)).toBe("text-tag-1");
    expect(projectSwatchClass("tag-9" as ProjectColor)).toBe("bg-tag-1");
  });
});
