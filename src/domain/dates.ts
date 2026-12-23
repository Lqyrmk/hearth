import type { IsoDate } from "./types";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const WEEKDAY_CN = ["日", "一", "二", "三", "四", "五", "六"] as const;

/** 本地时间 → "YYYY-MM-DD"。刻意不用 toISOString()，那会按 UTC 截断。 */
export function toIsoDate(date: Date): IsoDate {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayIso(now: Date = new Date()): IsoDate {
  return toIsoDate(now);
}

export function parseIsoDate(iso: IsoDate): Date {
  const match = ISO_DATE.exec(iso);
  if (!match) throw new Error(`Invalid IsoDate: ${iso}`);
  const year = Number(match[1] ?? NaN);
  const month = Number(match[2] ?? NaN);
  const day = Number(match[3] ?? NaN);
  return new Date(year, month - 1, day);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** a - b，单位天。 */
export function diffDays(a: IsoDate, b: IsoDate): number {
  const MS_PER_DAY = 86_400_000;
  return Math.round((parseIsoDate(a).getTime() - parseIsoDate(b).getTime()) / MS_PER_DAY);
}

/** 所在周的周一（ISO 周）。 */
export function startOfWeek(iso: IsoDate): IsoDate {
  const date = parseIsoDate(iso);
  const dow = date.getDay(); // 0 = 周日
  const backToMonday = dow === 0 ? 6 : dow - 1;
  date.setDate(date.getDate() - backToMonday);
  return toIsoDate(date);
}

export function endOfMonth(iso: IsoDate): IsoDate {
  const date = parseIsoDate(iso);
  return toIsoDate(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

export function isWeekend(iso: IsoDate): boolean {
  const dow = parseIsoDate(iso).getDay();
  return dow === 0 || dow === 6;
}

/** "12/16"，今年之外的加上年份。 */
export function formatMonthDay(iso: IsoDate, today: IsoDate = todayIso()): string {
  const date = parseIsoDate(iso);
  const md = `${date.getMonth() + 1}/${date.getDate()}`;
  return date.getFullYear() === parseIsoDate(today).getFullYear() ? md : `${date.getFullYear()}/${md}`;
}

/** "12月16日 周二" */
export function formatLong(iso: IsoDate): string {
  const date = parseIsoDate(iso);
  return `${date.getMonth() + 1}月${date.getDate()}日 周${WEEKDAY_CN[date.getDay()]}`;
}

/** "周二" */
export function formatWeekday(iso: IsoDate): string {
  return `周${WEEKDAY_CN[parseIsoDate(iso).getDay()]}`;
}

/**
 * 详情里日期字段的展示文案：近三天用「今天 / 明天 / 后天」开头，
 * 其余直接给带星期（跨年时带年份）的日期，避免「周六 · 12月26日 周六」这种重复。
 */
export function formatFieldDate(iso: IsoDate, today: IsoDate): string {
  const delta = diffDays(iso, today);
  const date = parseIsoDate(iso);
  const sameYear = date.getFullYear() === parseIsoDate(today).getFullYear();
  const long = sameYear ? formatLong(iso) : `${date.getFullYear()}年${formatLong(iso)}`;

  if (delta === 0) return `今天 · ${long}`;
  if (delta === 1) return `明天 · ${long}`;
  if (delta === 2) return `后天 · ${long}`;
  return long;
}

/** 相对今天的人话："今天" / "明天" / "逾期 3 天" / "12/16" */
export function formatDue(iso: IsoDate, today: IsoDate): string {
  const delta = diffDays(iso, today);
  if (delta === 0) return "今天";
  if (delta === 1) return "明天";
  if (delta === 2) return "后天";
  if (delta < 0) return `逾期 ${-delta} 天`;
  if (delta <= 7) return formatWeekday(iso);
  return formatMonthDay(iso, today);
}

export function nowInstant(now: Date = new Date()): string {
  return now.toISOString();
}
