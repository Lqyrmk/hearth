import { useMemo } from "react";
import { EmptyState } from "@/components/EmptyState";
import { IconBookmark, IconPencil } from "@/components/icons";
import { TodoRows } from "@/components/TodoRows";
import { useLists, useOpenTodos } from "@/data/queries";
import { todayIso } from "@/domain/dates";
import { buildAll } from "@/domain/today";
import { useVisibleIds } from "@/hooks/useVisibleIds";
import { cn } from "@/lib/cn";
import { projectTagClass } from "@/lib/projectTag";
import { useUi } from "@/stores/ui";

export function AllView() {
  const today = todayIso();
  const listFilter = useUi((state) => state.listFilter);
  const openProjectEditor = useUi((state) => state.openProjectEditor);

  const { data: todos = [] } = useOpenTodos();
  const { data: lists = [] } = useLists();

  const activeList = lists.find((list) => list.id === listFilter);
  const activeListId = activeList?.id ?? null;

  const items = useMemo(() => {
    const scoped = activeListId ? todos.filter((todo) => todo.listId === activeListId) : todos;
    return buildAll(scoped);
  }, [todos, activeListId]);

  const ids = useMemo(() => items.map((todo) => todo.id), [items]);
  useVisibleIds(ids);

  return (
    <div className="anim-rise">
      <header className="mb-6 px-3 pt-2">
        <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-faint">
          {activeList ? "Project" : "All"}
        </span>
        <div
          className={cn(
            "relative mt-1.5 flex items-baseline gap-2.5",
            activeList && "pr-10",
          )}
        >
          <h1 className="flex min-w-0 items-center gap-2 text-[26px] font-medium leading-none tracking-[-0.022em] text-ink">
            {activeList ? (
              <IconBookmark
                className={cn(
                  "h-[17px] w-3 shrink-0",
                  projectTagClass(activeList.color),
                )}
                aria-hidden="true"
              />
            ) : null}
            <span className="min-w-0 truncate">{activeList ? activeList.name : "全部"}</span>
          </h1>
          <span className="tnum shrink-0 text-[12.5px] text-ink-faint">{items.length}</span>

          {activeList ? (
            <button
              type="button"
              aria-label={`编辑项目「${activeList.name}」`}
              title="编辑项目"
              onClick={() => openProjectEditor(activeList.id)}
              className="absolute right-0 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-surface hover:text-ink focus-visible:bg-surface focus-visible:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember/35"
            >
              <IconPencil className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-[12.5px] text-ink-soft">
          有截止日的按日期排，没有的在最后
        </p>
      </header>

      {items.length === 0 ? (
        <EmptyState title="没有未完成的条目" hint="所有事情都清空了" />
      ) : (
        // 进入某个项目后，行尾不再重复项目标签；项目由标题里的书签和名字代表。
        <TodoRows
          todos={items}
          today={today}
          lists={activeList ? undefined : lists}
        />
      )}
    </div>
  );
}
