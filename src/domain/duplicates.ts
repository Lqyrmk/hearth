import { diffDays, formatDue, formatMonthDay } from "./dates";
import type { IsoDate, Todo, TodoList } from "./types";

/**
 * 查重用的标题归一化：统一全角/半角、忽略大小写、合并连续空白。
 * 只做完全相等比较，不做模糊匹配，避免把相似但不同的待办误判成重复。
 */
export function normalizeTitle(title: string): string {
  return title.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

function urgencyKey(todo: Todo): string {
  const date = todo.dueAt ?? todo.scheduledFor;
  return date ? `0${date}` : "1";
}

/**
 * 在未完成且未删除的条目里找同名条目。
 * 已完成的同名条目不算重复：周期性的事（交房租、买牛奶）可以再次创建。
 * 结果按紧急程度排列（有日期的在前、日期早的在前），方便提示里展示最该先看的那一条。
 */
export function findOpenDuplicates(todos: Todo[], title: string): Todo[] {
  const key = normalizeTitle(title);
  if (!key) return [];

  return todos
    .filter(
      (todo) =>
        todo.status === "open" &&
        todo.deletedAt === null &&
        normalizeTitle(todo.title) === key,
    )
    .sort(
      (a, b) =>
        urgencyKey(a).localeCompare(urgencyKey(b)) ||
        a.position - b.position ||
        a.createdAt.localeCompare(b.createdAt),
    );
}

export interface TodoPlace {
  /** 所属项目名；没有项目时是「无项目」 */
  listName: string;
  /** 到期或安排日期的人话；两者都没有时为 null */
  when: string | null;
}

function joinUnit(label: string, unit: string): string {
  // "明天" / "周三" 直接接单位；"12/30" 这类数字日期留一个空格。
  return /^\d/.test(label) ? `${label} ${unit}` : `${label}${unit}`;
}

function whenLabel(todo: Todo, today: IsoDate): string | null {
  if (todo.dueAt) {
    const delta = diffDays(todo.dueAt, today);
    if (delta < 0) return `已逾期 ${-delta} 天`;
    if (delta === 0) return "今天到期";
    return joinUnit(formatDue(todo.dueAt, today), "到期");
  }

  if (todo.scheduledFor) {
    const delta = diffDays(todo.scheduledFor, today);
    if (delta === 0) return "安排在今天";
    if (delta < 0) return `安排在 ${formatMonthDay(todo.scheduledFor, today)}（已过）`;
    const label = formatDue(todo.scheduledFor, today);
    return /^\d/.test(label) ? `安排在 ${label}` : `安排在${label}`;
  }

  return null;
}

/** 把同名待办的位置说成人话：在哪个项目、什么时候到期/安排在哪天。 */
export function todoPlace(todo: Todo, lists: TodoList[], today: IsoDate): TodoPlace {
  const listName = lists.find((list) => list.id === todo.listId)?.name ?? "无项目";
  return { listName, when: whenLabel(todo, today) };
}
