import { useMemo } from "react";
import { EmptyState } from "@/components/EmptyState";
import { TodoRows } from "@/components/TodoRows";
import { useLists, useOpenTodos } from "@/data/queries";
import { todayIso } from "@/domain/dates";
import { buildAll } from "@/domain/today";
import { useVisibleIds } from "@/hooks/useVisibleIds";
import { useUi } from "@/stores/ui";

export function AllView() {
  const today = todayIso();
  const listFilter = useUi((state) => state.listFilter);

  const { data: todos = [] } = useOpenTodos();
  const { data: lists = [] } = useLists();

  const listNames = useMemo(() => new Map(lists.map((list) => [list.id, list.name])), [lists]);
  const activeList = lists.find((list) => list.id === listFilter);

  const items = useMemo(() => {
    const scoped = listFilter ? todos.filter((todo) => todo.listId === listFilter) : todos;
    return buildAll(scoped);
  }, [todos, listFilter]);

  const ids = useMemo(() => items.map((todo) => todo.id), [items]);
  useVisibleIds(ids);

  return (
    <div className="anim-rise">
      <header className="mb-6 px-3 pt-2">
        <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-faint">
          All
        </span>
        <div className="mt-1.5 flex items-baseline gap-2.5">
          <h1 className="text-[26px] font-medium leading-none tracking-[-0.022em] text-ink">
            {activeList ? activeList.name : "全部"}
          </h1>
          <span className="tnum text-[12.5px] text-ink-faint">{items.length}</span>
        </div>
        <p className="mt-2 text-[12.5px] text-ink-soft">
          有截止日的按日期排，没有的在最后
        </p>
      </header>

      {items.length === 0 ? (
        <EmptyState title="没有未完成的条目" hint="所有事情都清空了" />
      ) : (
        <TodoRows todos={items} today={today} listNames={listNames} />
      )}
    </div>
  );
}
