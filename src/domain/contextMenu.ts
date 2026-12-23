export interface MenuPositionInput {
  /** 触发位置（通常是鼠标指针）的视口坐标 */
  x: number;
  y: number;
  /** 菜单测量后的宽高 */
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  /** 菜单与窗口边缘的最小留白 */
  margin?: number;
}

export interface MenuPoint {
  left: number;
  top: number;
}

/**
 * 把 fixed 定位的右键菜单收进窗口内。
 * 指针在中间时菜单从指针处展开；靠近右/下边缘时整体往回挪，永不超出视口。
 */
export function clampMenuPosition({
  x,
  y,
  width,
  height,
  viewportWidth,
  viewportHeight,
  margin = 8,
}: MenuPositionInput): MenuPoint {
  const maxLeft = Math.max(margin, viewportWidth - width - margin);
  const maxTop = Math.max(margin, viewportHeight - height - margin);

  return {
    left: Math.round(Math.min(Math.max(x, margin), maxLeft)),
    top: Math.round(Math.min(Math.max(y, margin), maxTop)),
  };
}
