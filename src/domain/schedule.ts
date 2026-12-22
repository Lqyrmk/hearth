import { diffDays, formatMonthDay, formatWeekday } from "./dates";
import type { IsoDate, Todo } from "./types";

export interface SchedulePatch {
  scheduledFor: IsoDate | null;
  dueAt?: IsoDate;
}

export interface ScheduleConflict {
  scheduledFor: IsoDate;
  dueAt: IsoDate;
}

export type ConflictResolution = "extend-due" | "advance-schedule";

export interface ConflictPatch {
  scheduledFor?: IsoDate;
  dueAt?: IsoDate;
}

/** 安排日晚于截止日时返回这两个日期，用来在详情里温和提示并给出修正。 */
export function scheduleConflict(
  todo: Pick<Todo, "scheduledFor" | "dueAt">,
): ScheduleConflict | null {
  if (todo.scheduledFor === null || todo.dueAt === null) return null;
  if (todo.scheduledFor <= todo.dueAt) return null;
  return { scheduledFor: todo.scheduledFor, dueAt: todo.dueAt };
}

/**
 * 一键对齐冲突的日期：
 *  - extend-due：把截止日顺延到安排日
 *  - advance-schedule：把安排日提前到截止日
 */
export function resolveScheduleConflict(
  todo: Pick<Todo, "scheduledFor" | "dueAt">,
  resolution: ConflictResolution,
): ConflictPatch | null {
  const conflict = scheduleConflict(todo);
  if (!conflict) return null;
  return resolution === "extend-due"
    ? { dueAt: conflict.scheduledFor }
    : { scheduledFor: conflict.dueAt };
}

/**
 * 在详情里改「安排到」时的补全规则：
 * 只有安排和截止都为空时，才把截止也填成同一天（补一次，不建立持续同步）。
 * 已有截止日绝不覆盖；清空安排日也不会连带清空截止日。
 */
export function scheduleChange(todo: Todo, scheduledFor: IsoDate | null): SchedulePatch {
  if (scheduledFor !== null && todo.scheduledFor === null && todo.dueAt === null) {
    return { scheduledFor, dueAt: scheduledFor };
  }
  return { scheduledFor };
}

/**
 * 未完成条目右端在没有截止日时的兜底显示。
 * 过去日期按具体日期显示，不能套用到期提醒的「逾期 N 天」。
 */
export function formatScheduledBadge(scheduledFor: IsoDate, today: IsoDate): string {
  const delta = diffDays(scheduledFor, today);
  if (delta === 0) return "安排 · 今天";
  if (delta === 1) return "安排 · 明天";
  if (delta === 2) return "安排 · 后天";
  if (delta > 2 && delta <= 7) return `安排 · ${formatWeekday(scheduledFor)}`;
  return `安排 · ${formatMonthDay(scheduledFor, today)}`;
}
