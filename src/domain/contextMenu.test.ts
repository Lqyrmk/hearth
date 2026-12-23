import { describe, expect, it } from "vitest";
import { clampMenuPosition } from "@/domain/contextMenu";

const VIEWPORT = { viewportWidth: 1080, viewportHeight: 720 };

describe("clampMenuPosition", () => {
  it("opens at the pointer when there is enough room", () => {
    expect(
      clampMenuPosition({ x: 120, y: 90, width: 200, height: 180, ...VIEWPORT }),
    ).toEqual({ left: 120, top: 90 });
  });

  it("pulls the menu back from the right and bottom edges", () => {
    expect(
      clampMenuPosition({ x: 1040, y: 700, width: 200, height: 180, ...VIEWPORT }),
    ).toEqual({ left: 872, top: 532 });
  });

  it("keeps the margin when the pointer sits outside the viewport", () => {
    expect(
      clampMenuPosition({ x: -20, y: -5, width: 200, height: 180, ...VIEWPORT }),
    ).toEqual({ left: 8, top: 8 });
  });

  it("honours a custom margin", () => {
    expect(
      clampMenuPosition({
        x: 1079,
        y: 719,
        width: 200,
        height: 180,
        margin: 12,
        ...VIEWPORT,
      }),
    ).toEqual({ left: 868, top: 528 });
  });

  it("pins small viewports to the top-left margin instead of overflowing negatively", () => {
    expect(
      clampMenuPosition({
        x: 50,
        y: 50,
        width: 300,
        height: 260,
        viewportWidth: 240,
        viewportHeight: 200,
      }),
    ).toEqual({ left: 8, top: 8 });
  });
});
