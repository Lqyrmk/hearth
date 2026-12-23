export type PopoverPlacement = "above" | "below";

export interface PopoverPositionInput {
  anchorLeft: number;
  anchorTop: number;
  anchorBottom: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  /** 弹层与触发框之间的间距 */
  gap?: number;
  /** 弹层与窗口边缘的最小留白 */
  margin?: number;
}

export interface PopoverPosition {
  left: number;
  top: number;
  placement: PopoverPlacement;
}

/**
 * 把浮层放在触发框下方；下方放不下且上方有空间时翻到上方。
 * 水平方向始终收在窗口内；两边都放不下时退回下方并尽量收进窗口。
 */
export function placePopover({
  anchorLeft,
  anchorTop,
  anchorBottom,
  width,
  height,
  viewportWidth,
  viewportHeight,
  gap = 6,
  margin = 8,
}: PopoverPositionInput): PopoverPosition {
  const maxLeft = Math.max(margin, viewportWidth - width - margin);
  const left = Math.round(Math.min(Math.max(anchorLeft, margin), maxLeft));

  const below = anchorBottom + gap;
  const above = anchorTop - gap - height;

  if (below + height <= viewportHeight - margin) {
    return { left, top: Math.round(below), placement: "below" };
  }
  if (above >= margin) {
    return { left, top: Math.round(above), placement: "above" };
  }

  const fallback = Math.max(margin, Math.min(below, viewportHeight - height - margin));
  return { left, top: Math.round(fallback), placement: "below" };
}
