import { describe, expect, it } from "vitest";
import {
  PROJECT_COLORS,
  PROJECT_COLOR_NAMES,
  isProjectColor,
  normalizeProjectColor,
  pickProjectColor,
} from "./projectColor";

describe("project colors", () => {
  it("keeps the six tag tokens in order and names every one", () => {
    expect(PROJECT_COLORS).toEqual(["tag-1", "tag-2", "tag-3", "tag-4", "tag-5", "tag-6"]);
    for (const color of PROJECT_COLORS) {
      expect(PROJECT_COLOR_NAMES[color]).toBeTruthy();
    }
  });

  it("recognises valid tokens and falls back for junk", () => {
    expect(isProjectColor("tag-4")).toBe(true);
    expect(isProjectColor("tag-7")).toBe(false);
    expect(isProjectColor(null)).toBe(false);
    expect(normalizeProjectColor("tag-5")).toBe("tag-5");
    expect(normalizeProjectColor("purple")).toBe("tag-1");
    expect(normalizeProjectColor(undefined)).toBe("tag-1");
  });
});

describe("pickProjectColor", () => {
  it("prefers a color no other project is using", () => {
    const used = ["tag-1", "tag-3", "tag-5", "tag-6"] as const;
    expect(pickProjectColor(used, () => 0)).toBe("tag-2");
    expect(pickProjectColor(used, () => 0.999)).toBe("tag-4");
  });

  it("picks from all six once every color is taken", () => {
    expect(pickProjectColor(PROJECT_COLORS, () => 0)).toBe("tag-1");
    expect(pickProjectColor(PROJECT_COLORS, () => 0.5)).toBe("tag-4");
    expect(pickProjectColor(PROJECT_COLORS, () => 0.999)).toBe("tag-6");
  });

  it("ignores duplicate and unknown usage and starts from all six when empty", () => {
    expect(pickProjectColor([], () => 0)).toBe("tag-1");
    expect(pickProjectColor([], () => 0.4)).toBe("tag-3");
    expect(pickProjectColor(["tag-2", "tag-2"], () => 0.999)).toBe("tag-6");
  });

  it("clamps out-of-range random values", () => {
    expect(pickProjectColor([], () => 1)).toBe("tag-6");
    expect(pickProjectColor([], () => -1)).toBe("tag-1");
    expect(pickProjectColor([], () => Number.NaN)).toBe("tag-1");
  });
});
