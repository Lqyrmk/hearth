import { addDays, parseIsoDate, startOfWeek, toIsoDate } from "./dates";
import type { IsoDate } from "./types";

export interface CalendarCell {
  date: IsoDate;
  /** 是否属于当前展示的月份（上下月补位为 false） */
  inMonth: boolean;
}

export type CalendarMoveKey =
  | "ArrowLeft"
  | "ArrowRight"
  | "ArrowUp"
  | "ArrowDown"
  | "Home"
  | "End"
  | "PageUp"
  | "PageDown";

/** 所在月的 1 号。 */
export function startOfMonth(iso: IsoDate): IsoDate {
  const date = parseIsoDate(iso);
  return toIsoDate(new Date(date.getFullYear(), date.getMonth(), 1));
}

/** 加减月份；目标月没有这一天时收在该月最后一天（1/31 + 1 月 = 2/28）。 */
export function addMonths(iso: IsoDate, delta: number): IsoDate {
  const date = parseIsoDate(iso);
  const target = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return toIsoDate(target);
}

/**
 * 月历网格：周一开头，只生成需要的 4～6 周（不留多余的空周）。
 * 前后补位的日期也返回真实日期，方便直接点击和跨月。
 */
export function monthGrid(iso: IsoDate): CalendarCell[][] {
  const first = startOfMonth(iso);
  const firstDate = parseIsoDate(first);
  const mondayOffset = (firstDate.getDay() + 6) % 7;
  const lastDay = new Date(firstDate.getFullYear(), firstDate.getMonth() + 1, 0).getDate();
  const weekCount = Math.ceil((mondayOffset + lastDay) / 7);
  const start = addDays(first, -mondayOffset);
  const monthPrefix = first.slice(0, 7);

  const weeks: CalendarCell[][] = [];
  for (let week = 0; week < weekCount; week += 1) {
    const cells: CalendarCell[] = [];
    for (let day = 0; day < 7; day += 1) {
      const date = addDays(start, week * 7 + day);
      cells.push({ date, inMonth: date.slice(0, 7) === monthPrefix });
    }
    weeks.push(cells);
  }

  return weeks;
}

/** "2026年12月" */
export function formatMonthLabel(iso: IsoDate): string {
  const date = parseIsoDate(iso);
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

/** 月历里的键盘移动：方向键按天/按周，Home/End 到本周首尾，PageUp/PageDown 翻月。 */
export function moveCalendarDate(iso: IsoDate, key: CalendarMoveKey): IsoDate {
  switch (key) {
    case "ArrowLeft":
      return addDays(iso, -1);
    case "ArrowRight":
      return addDays(iso, 1);
    case "ArrowUp":
      return addDays(iso, -7);
    case "ArrowDown":
      return addDays(iso, 7);
    case "Home":
      return startOfWeek(iso);
    case "End":
      return addDays(startOfWeek(iso), 6);
    case "PageUp":
      return addMonths(iso, -1);
    case "PageDown":
      return addMonths(iso, 1);
  }
}
