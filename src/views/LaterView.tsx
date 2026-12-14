import { useMemo } from "react";
import { EmptyState } from "@/components/EmptyState";
import { TodoRows } from "@/components/TodoRows";
import { useLists, useOpenTodos } from "@/data/queries";
import { endOfMonth, todayIso } from "@/domain/dates";
import { buildLater } from "@/domain/today";
import { useVisibleIds } from "@/hooks/useVisibleIds";

export function LaterView() {
  const today = todayIso();

  const { data: todos = [] } = useOpenTodos();
  const { data: lists = [] } = useLists();

  const listNames = useMemo(() => new Map(lists.map((list) => [list.id, list.name])), [lists]);
  const items = useMemo(() => buildLater(todos, endOfMonth(today)), [todos, today]);

  const ids = useMemo(() => items.map((todo) => todo.id), [items]);
  useVisibleIds(ids);

  return (
    <div className="anim-rise">
      <header className="mb-6 px-3 pt-2">
        <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-faint">
          Later
        </span>
        <div className="mt-1.5 flex items-baseline gap-2.5">
          <h1 className="text-[26px] font-medium leading-none tracking-[-0.022em] text-ink">
            以后
          </h1>
          <span className="tnum text-[12.5px] text-ink-faint">{items.length}</span>
        </div>
        <p className="mt-2 text-[12.5px] text-ink-soft">超过本月的事，先放在这里</p>
      </header>

      {items.length === 0 ? (
        <EmptyState title="没有更远的事情" hint="有截止日的和排到月底之后的会出现在这里" />
      ) : (
        <TodoRows todos={items} today={today} listNames={listNames} />
      )}
    </div>
  );
}
