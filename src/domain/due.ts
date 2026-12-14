import { diffDays } from "./dates";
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
