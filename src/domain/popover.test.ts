import { describe, expect, it } from "vitest";
import { placePopover } from "@/domain/popover";

const VIEWPORT = { viewportWidth: 1080, viewportHeight: 720 };
const ANCHOR = { anchorLeft: 200, anchorTop: 100, anchorBottom: 136 };

describe("placePopover", () => {
  it("opens below the trigger with a small gap", () => {
    expect(placePopover({ ...ANCHOR, width: 320, height: 380, ...VIEWPORT })).toEqual({
      left: 200,
      top: 142,
      placement: "below",
    });
  });

  it("flips above when there is not enough room below", () => {
    expect(
      placePopover({
        anchorLeft: 200,
        anchorTop: 500,
        anchorBottom: 536,
        width: 320,
        height: 380,
        ...VIEWPORT,
      }),
    ).toEqual({ left: 200, top: 114, placement: "above" });
  });

  it("clamps horizontally near the right edge", () => {
    expect(
      placePopover({ ...ANCHOR, anchorLeft: 1000, width: 320, height: 380, ...VIEWPORT }),
    ).toEqual({ left: 752, top: 142, placement: "below" });
  });

  it("keeps the popover inside a viewport smaller than itself", () => {
    expect(
      placePopover({
        anchorLeft: 10,
        anchorTop: 10,
        anchorBottom: 40,
        width: 320,
        height: 380,
        viewportWidth: 300,
        viewportHeight: 300,
      }),
    ).toEqual({ left: 8, top: 8, placement: "below" });
  });
});
