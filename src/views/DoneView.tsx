import { useMemo } from "react";
import { EmptyState } from "@/components/EmptyState";
import { TodoGroup } from "@/components/TodoGroup";
import { TodoRows } from "@/components/TodoRows";
import { useDoneTodos } from "@/data/queries";
import { addDays, formatMonthDay, startOfWeek, toIsoDate, todayIso } from "@/domain/dates";
import type { IsoDate, Todo } from "@/domain/types";
import { useVisibleIds } from "@/hooks/useVisibleIds";

function weekLabel(start: IsoDate, thisWeek: IsoDate): string {
  if (start === thisWeek) return "本周";
  if (start === addDays(thisWeek, -7)) return "上周";
  return `${formatMonthDay(start)} 那周`;
}

export function DoneView() {
  const today = todayIso();
  const thisWeek = startOfWeek(today);

  const { data: done = [] } = useDoneTodos();

  const groups = useMemo(() => {
    const buckets = new Map<IsoDate, Todo[]>();

    for (const todo of done) {
      const completed =
        todo.completedOn ?? (todo.completedAt ? toIsoDate(new Date(todo.completedAt)) : null);
      if (!completed) continue;
      const key = startOfWeek(completed);
      const bucket = buckets.get(key);
      if (bucket) bucket.push(todo);
      else buckets.set(key, [todo]);
    }

    return [...buckets.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [done]);

  const ids = useMemo(() => done.map((todo) => todo.id), [done]);
  useVisibleIds(ids);

  return (
    <div className="anim-rise">
      <header className="mb-6 px-3 pt-2">
        <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-faint">
          Done
        </span>
        <div className="mt-1.5 flex items-baseline gap-2.5">
          <h1 className="text-[26px] font-medium leading-none tracking-[-0.022em] text-ink">
            已完成
          </h1>
          <span className="tnum text-[12.5px] text-ink-faint">{done.length}</span>
        </div>
        <p className="mt-2 text-[12.5px] text-ink-soft">最近完成的排在前面</p>
      </header>

      {done.length === 0 ? (
        <EmptyState title="还没有完成的事情" hint="勾掉第一件，热力图就开始亮起来" />
      ) : null}

      {groups.map(([week, todos]) => (
        <TodoGroup
          key={week}
          title={weekLabel(week, thisWeek)}
          count={todos.length}
          collapsible
          defaultOpen={week === thisWeek || week === addDays(thisWeek, -7)}
        >
          <TodoRows todos={todos} today={today} />
        </TodoGroup>
      ))}
    </div>
  );
}
