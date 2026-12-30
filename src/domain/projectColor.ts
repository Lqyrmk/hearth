import type { ProjectColor } from "./types";

/** 项目书签固定 6 枚清透粉彩，顺序与 --tag-1..6 一一对应。 */
export const PROJECT_COLORS = [
  "tag-1",
  "tag-2",
  "tag-3",
  "tag-4",
  "tag-5",
  "tag-6",
] as const satisfies readonly ProjectColor[];

/** 给选色按钮的提示和读屏用的颜色名。 */
export const PROJECT_COLOR_NAMES: Record<ProjectColor, string> = {
  "tag-1": "珊瑚",
  "tag-2": "薄荷",
  "tag-3": "湖青",
  "tag-4": "雾蓝",
  "tag-5": "丁香",
  "tag-6": "樱粉",
};

export function isProjectColor(value: unknown): value is ProjectColor {
  return (
    typeof value === "string" &&
    (PROJECT_COLORS as readonly string[]).includes(value)
  );
}

/** 旧数据或异常值兜底到第一枚颜色，保证界面永远有书签色可画。 */
export function normalizeProjectColor(value: unknown): ProjectColor {
  return isProjectColor(value) ? value : "tag-1";
}

/**
 * 新建项目「不选就随机」：先挑还没被其他项目占用的颜色，六枚都占了才在六色里随机。
 * random 可注入，便于单测边界。
 */
export function pickProjectColor(
  used: Iterable<ProjectColor>,
  random: () => number = Math.random,
): ProjectColor {
  const taken = new Set(used);
  const free = PROJECT_COLORS.filter((color) => !taken.has(color));
  const pool: readonly ProjectColor[] = free.length > 0 ? free : PROJECT_COLORS;
  const roll = Math.floor(random() * pool.length);
  const index = Math.min(pool.length - 1, Math.max(0, Number.isFinite(roll) ? roll : 0));
  return pool[index] ?? PROJECT_COLORS[0];
}
