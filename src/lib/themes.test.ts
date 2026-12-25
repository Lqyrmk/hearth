import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME,
  THEME_PRESETS,
  getThemePreset,
  isThemeId,
} from "@/lib/themes";

describe("theme presets", () => {
  it("lists six presets with unique ids and the default first", () => {
    expect(THEME_PRESETS).toHaveLength(6);
    expect(new Set(THEME_PRESETS.map((preset) => preset.id)).size).toBe(6);
    expect(THEME_PRESETS[0]).toBe(DEFAULT_THEME);
    expect(DEFAULT_THEME.id).toBe("ember");
  });

  it("recognises only known theme ids", () => {
    expect(isThemeId("mist")).toBe(true);
    expect(isThemeId("mono")).toBe(true);
    expect(isThemeId("ember")).toBe(true);
    expect(isThemeId("nope")).toBe(false);
    expect(isThemeId(null)).toBe(false);
    expect(isThemeId(7)).toBe(false);
  });

  it("resolves every preset and keeps a fallback", () => {
    expect(getThemePreset("rose").name).toBe("蔷薇");
    expect(getThemePreset("ember")).toBe(DEFAULT_THEME);
  });
});
