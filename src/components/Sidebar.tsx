import { useMemo, useRef, useState } from "react";
import packageJson from "../../package.json";
import { IconBookmark, IconFlame, IconPlus } from "@/components/icons";
import { ThemePicker } from "@/components/ThemePicker";
import {
  useCreateList,
  useDoneTodos,
  useLists,
  useOpenTodos,
} from "@/data/queries";
import { endOfMonth, todayIso } from "@/domain/dates";
import { buildLater, buildToday, openCountsByList } from "@/domain/today";
import { cn } from "@/lib/cn";
import { projectTagClass, type ProjectTagClass } from "@/lib/projectTag";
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
        {lists.map((list, index) => (
          <NavItem
            key={list.id}
            label={list.name}
            count={listCounts.get(list.id) ?? 0}
            marker={projectTagClass(index)}
            active={listFilter === list.id}
            onClick={() => {
              setListFilter(list.id);
              setView("all");
            }}
          />
        ))}
        <NewListInput />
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
  marker,
  active,
  onClick,
}: {
  label: string;
  count?: number;
  marker?: ProjectTagClass;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center rounded-md px-2.5 py-[6px] text-left text-[13px] transition-colors duration-120",
        active
          ? "bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.045)]"
          : "text-ink-soft hover:bg-surface/50 hover:text-ink",
      )}
    >
      {marker ? (
        <IconBookmark className={cn("mr-1.5 h-[10px] w-[7px] shrink-0", marker)} aria-hidden="true" />
      ) : null}
      <span className="flex-1 truncate">{label}</span>
      {count ? (
        <span className="tnum text-[11px] text-ink-faint">{count}</span>
      ) : null}
    </button>
  );
}

function NewListInput() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  /** Escape 取消时，组件卸载会触发 blur；用它吃掉那次误提交。 */
  const skipSubmit = useRef(false);
  const createList = useCreateList();
  const toast = useUi((state) => state.toast);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-0.5 flex items-center gap-1.5 rounded-md px-2.5 py-[6px] text-left text-[12.5px] text-ink-faint transition-colors hover:bg-surface/40 hover:text-ink-soft"
      >
        <IconPlus className="size-3" />
        新建项目
      </button>
    );
  }

  const submit = () => {
    if (skipSubmit.current) {
      skipSubmit.current = false;
      return;
    }

    const value = name.trim();
    if (value) {
      createList.mutate(value, {
        onSuccess: () => {
          toast(`已创建项目「${value}」`, { tone: "success" });
        },
        onError: () => {
          toast(`没能创建项目「${value}」，请再试一次`, { tone: "error" });
        },
      });
    }
    setName("");
    setOpen(false);
  };

  return (
    <input
      autoFocus
      value={name}
      onChange={(event) => setName(event.target.value)}
      onBlur={submit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          // 只走 blur 一条提交路径，避免 Enter 和 blur 各建一次
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          skipSubmit.current = true;
          setName("");
          setOpen(false);
        }
      }}
      placeholder="项目名称"
      className="mx-1 mt-1 rounded-md border border-line bg-surface px-2 py-1 text-[12.5px] text-ink outline-none placeholder:text-ink-faint"
    />
  );
}
