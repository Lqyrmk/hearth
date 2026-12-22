import { useMemo } from "react";
import { EmptyState } from "@/components/EmptyState";
import { WeekStrip } from "@/components/Heatmap";
import { TodoGroup } from "@/components/TodoGroup";
import { TodoRows } from "@/components/TodoRows";
import { useHeatmap, useOpenTodos } from "@/data/queries";
import { addDays, formatLong, todayIso } from "@/domain/dates";
import { buildToday } from "@/domain/today";
import { useVisibleIds } from "@/hooks/useVisibleIds";

export function TodayView() {
  const today = todayIso();
  const weekStart = addDays(today, -6);

  const { data: todos = [] } = useOpenTodos();
  const { data: weekCounts = [] } = useHeatmap(weekStart, today);

  const view = useMemo(() => buildToday(todos, today), [todos, today]);
  const ids = useMemo(
    () => [...view.overdue, ...view.leftovers, ...view.today].map((todo) => todo.id),
    [view],
  );
  useVisibleIds(ids);

  const total = ids.length;

  return (
    <div className="anim-rise">
      <header className="mb-7 flex items-end justify-between gap-6 px-3 pt-2">
        <div className="min-w-0">
          <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-faint">
            Today
          </span>
          <h1 className="mt-1.5 text-[26px] font-medium leading-none tracking-[-0.022em] text-ink">
            {formatLong(today)}
          </h1>
          <p className="mt-2 text-[12.5px] text-ink-soft">
            {total > 0 ? `${total} 件待完成` : "今天还空着"}
          </p>
        </div>
        <WeekStrip counts={weekCounts} />
      </header>

      {total === 0 ? (
        <EmptyState title="今天没有安排" hint="在下面输入框记一件事，或者从「全部」里挑几件" />
      ) : null}

      <TodoGroup
        title="已逾期"
        count={view.overdue.length}
        hint="已经过了截止日"
      >
        <TodoRows todos={view.overdue} today={today} />
      </TodoGroup>

      <TodoGroup
        title="遗留"
        count={view.leftovers.length}
        hint="以前排过，还没做完"
      >
        <TodoRows todos={view.leftovers} today={today} />
      </TodoGroup>

      <TodoGroup title="今天" count={view.today.length} hint="安排在今天，或今天截止">
        <TodoRows todos={view.today} today={today} />
      </TodoGroup>
    </div>
  );
}
