import { useMemo } from "react";
import packageJson from "../../package.json";
import { IconBookmark, IconFlame, IconPencil, IconPlus } from "@/components/icons";
import { ThemePicker } from "@/components/ThemePicker";
import { useDoneTodos, useLists, useOpenTodos } from "@/data/queries";
import { endOfMonth, todayIso } from "@/domain/dates";
import { buildLater, buildToday, openCountsByList } from "@/domain/today";
import type { TodoList } from "@/domain/types";
import { cn } from "@/lib/cn";
import { projectTagClass } from "@/lib/projectTag";
import { useUi, type ViewKey } from "@/stores/ui";

const VIEWS: { key: ViewKey; label: string }[] = [
  { key: "today", label: "今天" },
  { key: "all", label: "全部" },
  { key: "later", label: "以后" },
  { key: "done", label: "已完成" },
  { key: "stats", label: "统计" },
];

export function Sidebar() {
  const view = useUi((state) => state.view);
  const setView = useUi((state) => state.setView);
  const listFilter = useUi((state) => state.listFilter);
  const setListFilter = useUi((state) => state.setListFilter);
  const openProjectEditor = useUi((state) => state.openProjectEditor);

  const { data: todos = [] } = useOpenTodos();
  const { data: done = [] } = useDoneTodos();
  const { data: lists = [] } = useLists();

  const today = todayIso();

  const counts = useMemo<Record<ViewKey, number>>(() => {
    const todayView = buildToday(todos, today);
    const later = buildLater(todos, endOfMonth(today));
    return {
      today: todayView.overdue.length + todayView.leftovers.length + todayView.today.length,
      all: todos.length,
      later: later.length,
      done: done.length,
      stats: 0,
    };
  }, [todos, done, today]);

  const listCounts = useMemo(() => openCountsByList(todos), [todos]);

  return (
    <aside className="flex w-[216px] shrink-0 flex-col border-r border-line bg-panel">
      <div data-tauri-drag-region className="flex h-11 shrink-0 items-center gap-1.5 px-4">
        <IconFlame className="size-[13px] text-ember" />
        <span className="text-[13px] font-medium tracking-[-0.01em] text-ink">hearth</span>
      </div>

      <nav className="flex flex-col gap-px px-2.5 pt-1">
        {VIEWS.map(({ key, label }) => (
          <NavItem
            key={key}
            label={label}
            count={counts[key]}
            active={view === key && listFilter === null}
            onClick={() => {
              setListFilter(null);
              setView(key);
            }}
          />
        ))}
      </nav>

      <div className="mt-6 flex items-baseline justify-between px-4 pb-1">
        <span className="text-[11px] font-medium text-ink-faint">项目</span>
      </div>

      <div className="flex flex-col gap-px overflow-y-auto px-2.5 pb-2">
        {lists.map((list) => (
          <ProjectNavItem
            key={list.id}
            list={list}
            count={listCounts.get(list.id) ?? 0}
            active={listFilter === list.id}
            onSelect={() => {
              setListFilter(list.id);
              setView("all");
            }}
            onEdit={() => openProjectEditor(list.id)}
          />
        ))}

        <button
          type="button"
          onClick={() => openProjectEditor(null)}
          className="mt-0.5 flex items-center gap-1.5 rounded-md px-2.5 py-[6px] text-left text-[12.5px] text-ink-faint transition-colors hover:bg-surface/40 hover:text-ink-soft focus-visible:bg-surface/40 focus-visible:text-ink-soft focus-visible:outline-none"
        >
          <IconPlus className="size-3" aria-hidden="true" />
          新建项目
        </button>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-line/70 px-3 py-2.5">
        <ThemePicker />
        <span className="text-[10.5px] text-ink-faint">v{packageJson.version}</span>
      </div>
    </aside>
  );
}

function NavItem({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center rounded-md px-2.5 py-[6px] text-left text-[13px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ember/35",
        active
          ? "bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.045)]"
          : "text-ink-soft hover:bg-surface/50 hover:text-ink",
      )}
    >
      <span className="flex-1 truncate">{label}</span>
      {count ? (
        <span className="tnum text-[11px] text-ink-faint">{count}</span>
      ) : null}
    </button>
  );
}

/**
 * 侧栏项目行：整行点击进入项目；悬停或键盘聚焦时右侧的计数让位给铅笔，点开编辑弹窗。
 * 两个按钮是兄弟而不是嵌套，避免按钮套按钮导致的无障碍和点击问题。
 */
function ProjectNavItem({
  list,
  count,
  active,
  onSelect,
  onEdit,
}: {
  list: TodoList;
  count: number;
  active: boolean;
  onSelect: () => void;
  onEdit: () => void;
}) {
  return (
    <div
      data-project-id={list.id}
      className={cn(
        "group flex w-full items-center rounded-md pr-1 transition-colors duration-120",
        active
          ? "bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.045)]"
          : "text-ink-soft hover:bg-surface/50 hover:text-ink",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center rounded-md py-[6px] pl-2.5 pr-1 text-left text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ember/35"
      >
        <IconBookmark
          className={cn("mr-1.5 h-[10px] w-[7px] shrink-0", projectTagClass(list.color))}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate">{list.name}</span>
      </button>

      <span className="relative grid size-[22px] shrink-0 place-items-center">
        {count ? (
          <span className="tnum col-start-1 row-start-1 text-[11px] text-ink-faint transition-opacity group-hover:opacity-0 group-focus-within:opacity-0">
            {count}
          </span>
        ) : null}
        <button
          type="button"
          aria-label={`编辑项目「${list.name}」`}
          title="编辑项目"
          onClick={onEdit}
          className="pointer-events-none col-start-1 row-start-1 grid size-[22px] place-items-center rounded-[7px] text-ink-faint opacity-0 transition-colors hover:bg-ink/10 hover:text-ink focus-visible:bg-ink/10 focus-visible:text-ink focus-visible:opacity-100 focus-visible:outline-none group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
        >
          <IconPencil className="size-3" aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}
