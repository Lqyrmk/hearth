import { parseIsoDate, toIsoDate } from "./dates";
import type { IsoDate, IsoInstant, Todo } from "./types";

export interface CompletionPromptInfo {
  /** 选择「正常完成」时计入的过去日期 */
  backfillDate: IsoDate;
  /** 是否已过截止日；只影响弹窗标题，安排日早于今天也会询问 */
  overdue: boolean;
}

/**
 * 完成一条待办前是否需要询问补记日期。
 *
 * 规则：「安排到」优先，其次截止日；只有早于今天的日期才需要询问。
 * 两个日期都在今天或以后（或没有日期）时返回 null，按今天完成即可。
 */
export function completionPromptFor(
  todo: Pick<Todo, "dueAt" | "scheduledFor">,
  today: IsoDate,
): CompletionPromptInfo | null {
  const scheduledPast = todo.scheduledFor !== null && todo.scheduledFor < today;
  const duePast = todo.dueAt !== null && todo.dueAt < today;
  const backfillDate = scheduledPast ? todo.scheduledFor : duePast ? todo.dueAt : null;

  if (backfillDate === null) return null;

  return { backfillDate, overdue: duePast };
}

/**
 * 按指定的本地日期生成完成时间戳。
 * 补记到过去某天时保留点击时刻的本地时分秒，日期换成补记日；
 * 选今天则直接用点击时刻。这样 completed_at 与 completed_on 的本地日期始终一致，
 * 「已完成」列表的归档和排序也会落在所选的完成日。
 */
export function completionTimestampFor(completedOn: IsoDate, clickedAt: Date): IsoInstant {
  if (completedOn === toIsoDate(clickedAt)) return clickedAt.toISOString();

  const target = parseIsoDate(completedOn);
  target.setHours(
    clickedAt.getHours(),
    clickedAt.getMinutes(),
    clickedAt.getSeconds(),
    clickedAt.getMilliseconds(),
  );
  return target.toISOString();
}
