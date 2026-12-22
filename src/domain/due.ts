import { diffDays, formatDue } from "./dates";
import type { IsoDate } from "./types";

export type DueTone = "overdue" | "today" | "upcoming" | "none";

/** 只区分三种视觉状态：逾期、今天、往后。 */
export function dueTone(dueAt: IsoDate | null, today: IsoDate): DueTone {
  if (!dueAt) return "none";
  const delta = diffDays(dueAt, today);
  if (delta < 0) return "overdue";
  if (delta === 0) return "today";
  return "upcoming";
}

/** 未完成条目右端的截止徽标；带上「截止 ·」前缀，和「安排 ·」区分开。 */
export function formatDueBadge(dueAt: IsoDate, today: IsoDate): string {
  return `截止 · ${formatDue(dueAt, today)}`;
}

export type CompletionTone = "on-time" | "late";

export interface CompletionBadge {
  tone: CompletionTone;
  label: string;
}

/**
 * 已完成条目的完成标签：拿完成计入日期（completed_on）和截止日比较，
 * 而不是拿今天和截止日比较。没有截止日或完成日期时不显示。
 */
export function completionBadge(
  completedOn: IsoDate | null,
  dueAt: IsoDate | null,
): CompletionBadge | null {
  if (!completedOn || !dueAt) return null;

  const daysLate = diffDays(completedOn, dueAt);
  if (daysLate <= 0) return { tone: "on-time", label: "按时完成" };
  return { tone: "late", label: `逾期 ${daysLate} 天完成` };
}
