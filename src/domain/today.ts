import type { IsoDate, Todo, TodayView } from "./types";

function byPosition(a: Todo, b: Todo): number {
  return a.position - b.position || a.createdAt.localeCompare(b.createdAt);
}

function byDate(a: string | null, b: string | null): number {
  return (a ?? "").localeCompare(b ?? "");
}

/**
 * 「今天」视图的三段规则：
 *  leftovers —— 以前安排过、还没做完的（自动滚入，顶部分组）
 *  scheduled —— 今天主动安排的，按手动顺序
 *  due       —— 今天或更早到期，但没有手动排进今天的
 */
export function buildToday(todos: Todo[], today: IsoDate): TodayView {
  const live = todos.filter((t) => t.status === "open" && t.deletedAt === null);

  const leftovers = live
    .filter((t) => t.scheduledFor !== null && t.scheduledFor < today)
    .sort((a, b) => byDate(a.scheduledFor, b.scheduledFor) || byPosition(a, b));

  const scheduled = live
    .filter((t) => t.scheduledFor === today)
    .sort(byPosition);

  const due = live
    .filter(
      (t) =>
        t.dueAt !== null &&
        t.dueAt <= today &&
        // 排在过去的事已经在「遗留」里，排到未来但今天到期的事仍要浮上来；
        // 不排除的话同一条会在两组里各出现一次。
        (t.scheduledFor === null || t.scheduledFor > today),
    )
    .sort((a, b) => byDate(a.dueAt, b.dueAt) || byPosition(a, b));

  return { leftovers, scheduled, due };
}

/** 逾期但没完成的条数，用于侧栏角标。 */
export function overdueCount(todos: Todo[], today: IsoDate): number {
  return todos.filter(
    (t) => t.status === "open" && t.deletedAt === null && t.dueAt !== null && t.dueAt < today,
  ).length;
}

/**
 * 侧栏项目角标：每个项目下未完成、未删除的条数。
 * 与点击项目后进入的「全部 + 项目筛选」视图口径一致，不计已完成。
 */
export function openCountsByList(todos: Todo[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const todo of todos) {
    if (todo.status !== "open" || todo.deletedAt !== null || todo.listId === null) continue;
    counts.set(todo.listId, (counts.get(todo.listId) ?? 0) + 1);
  }
  return counts;
}

/** 「以后」视图：日期超过本月末，或没日期但被标记为以后（scheduled_for 超月末）。 */
export function buildLater(todos: Todo[], monthEnd: IsoDate): Todo[] {
  return todos
    .filter((t) => t.status === "open" && t.deletedAt === null)
    .filter(
      (t) =>
        (t.dueAt !== null && t.dueAt > monthEnd) ||
        (t.scheduledFor !== null && t.scheduledFor > monthEnd),
    )
    .sort((a, b) => {
      const aDate = a.dueAt ?? a.scheduledFor ?? "";
      const bDate = b.dueAt ?? b.scheduledFor ?? "";
      return aDate.localeCompare(bDate) || byPosition(a, b);
    });
}

/** 「全部」视图：未完成，有截止日的升序在前，无日期的按创建时间倒序沉底。 */
export function buildAll(todos: Todo[]): Todo[] {
  const live = todos.filter((t) => t.status === "open" && t.deletedAt === null);
  const dated = live
    .filter((t) => t.dueAt !== null)
    .sort((a, b) => byDate(a.dueAt, b.dueAt) || byPosition(a, b));
  const undated = live
    .filter((t) => t.dueAt === null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return [...dated, ...undated];
}
