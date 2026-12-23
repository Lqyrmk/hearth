import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { IconTrash } from "@/components/icons";
import { useDoneTodos, useOpenTodos } from "@/data/queries";
import { clampMenuPosition } from "@/domain/contextMenu";
import { todayIso } from "@/domain/dates";
import type { Todo } from "@/domain/types";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { useTodoActions } from "@/hooks/useTodoActions";
import { cn } from "@/lib/cn";
import { useUi, type ContextMenuState } from "@/stores/ui";

interface MenuItem {
  key: string;
  label: string;
  hint?: string;
  kind?: "default" | "danger";
  icon?: typeof IconTrash;
  run: () => void;
}

/**
 * 列表行的右键菜单（Shift+F10 / 菜单键也能打开）。
 * 删除、完成、排期都复用 useTodoActions，因此在菜单里操作同样有提示条和撤销。
 */
export function TodoContextMenu() {
  const menu = useUi((state) => state.contextMenu);
  const close = useUi((state) => state.closeContextMenu);
  const { data: open = [] } = useOpenTodos();
  const { data: done = [] } = useDoneTodos();

  const todo = menu
    ? (open.find((item) => item.id === menu.todoId) ?? done.find((item) => item.id === menu.todoId))
    : undefined;

  // 待办被外部删掉（另一个窗口、撤销等）时，别留下一个指向空气的菜单。
  useEffect(() => {
    if (menu && !todo) close();
  }, [menu, todo, close]);

  if (!menu || !todo) return null;

  return <ContextMenuBody key={menu.todoId} menu={menu} todo={todo} onClose={close} />;
}

function ContextMenuBody({
  menu,
  todo,
  onClose,
}: {
  menu: ContextMenuState;
  todo: Todo;
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const select = useUi((state) => state.select);
  const openDetail = useUi((state) => state.openDetail);
  const requestCompletion = useRequestCompletion();
  const {
    completeTodo,
    uncompleteTodo,
    scheduleToDay,
    removeTodo,
  } = useTodoActions();

  const today = todayIso();
  const isDone = todo.status === "done";
  const canScheduleToday = !isDone && todo.scheduledFor !== today;

  const items: MenuItem[] = [
    {
      key: "detail",
      label: "打开详情",
      hint: "Enter",
      run: () => {
        select(todo.id);
        openDetail(todo.id);
      },
    },
    {
      key: "toggle",
      label: isDone ? "标记未完成" : "标记完成",
      hint: "Space",
      run: () => {
        if (isDone) {
          uncompleteTodo(todo);
          return;
        }
        if (requestCompletion(todo, today)) return;
        completeTodo(todo, { completedOn: today });
      },
    },
  ];

  if (canScheduleToday) {
    items.push({
      key: "today",
      label: "排进今天",
      hint: "T",
      run: () => scheduleToDay(todo, today),
    });
  }

  const deleteItem: MenuItem = {
    key: "delete",
    label: "删除",
    hint: "Delete",
    kind: "danger",
    icon: IconTrash,
    run: () => removeTodo(todo),
  };

  const itemSignature = [...items.map((item) => item.key), deleteItem.key].join(",");

  useLayoutEffect(() => {
    const element = menuRef.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    setPosition(
      clampMenuPosition({
        x: menu.x,
        y: menu.y,
        width: rect.width,
        height: rect.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      }),
    );
  }, [menu.x, menu.y, itemSignature]);

  // 等测量定位完成（visibility 可见）后再聚焦，否则 focus() 会落在隐藏元素上失效。
  // 键盘打开和鼠标右键打开都落在第一项，方向键可以接着用。
  const positioned = position !== null;
  useEffect(() => {
    if (!positioned) return;
    const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
    first?.focus({ preventScroll: true });
  }, [positioned]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    const onScroll = () => onClose();
    const onResize = () => onClose();
    const onBlur = () => onClose();

    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", onBlur);
    };
  }, [onClose]);

  const activate = (item: MenuItem) => {
    onClose();
    item.run();
  };

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;

    const nodes = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    );
    if (nodes.length === 0) return;

    const current = nodes.indexOf(document.activeElement as HTMLButtonElement);
    const focusAt = (index: number) => {
      nodes[(index + nodes.length) % nodes.length]?.focus();
    };

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusAt(current + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        focusAt(current - 1);
        break;
      case "Home":
        event.preventDefault();
        focusAt(0);
        break;
      case "End":
        event.preventDefault();
        focusAt(nodes.length - 1);
        break;
      case "Tab":
        onClose();
        break;
      default:
        break;
    }
  };

  const renderItem = (item: MenuItem) => {
    const Icon = item.icon;
    const danger = item.kind === "danger";

    return (
      <button
        key={item.key}
        type="button"
        role="menuitem"
        onClick={() => activate(item)}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2.5 py-[7px] text-left text-[13px] transition-colors",
          danger
            ? "font-medium text-danger hover:bg-danger/10 focus-visible:bg-danger/10"
            : "text-ink hover:bg-ember-soft hover:text-ember focus-visible:bg-ember-soft focus-visible:text-ember",
        )}
      >
        {Icon ? <Icon className="size-3.5 shrink-0" /> : null}
        <span className="flex-1 truncate">{item.label}</span>
        {item.hint ? (
          <span
            className={cn(
              "tnum shrink-0 text-[11px] font-normal",
              danger ? "text-danger/60" : "text-ink-faint",
            )}
          >
            {item.hint}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`「${todo.title}」的操作`}
      data-todo-menu
      onKeyDown={onMenuKeyDown}
      onContextMenu={(event) => event.preventDefault()}
      style={{
        left: position?.left ?? menu.x,
        top: position?.top ?? menu.y,
        visibility: position ? "visible" : "hidden",
      }}
      className="anim-fade fixed z-50 w-[208px] rounded-xl border border-line bg-surface p-1.5 text-ink shadow-[0_18px_44px_-16px_rgba(0,0,0,0.42),0_2px_8px_rgba(0,0,0,0.06)]"
    >
      <div className="flex flex-col gap-px">{items.map(renderItem)}</div>
      <div role="separator" className="my-1.5 h-px bg-line" />
      {renderItem(deleteItem)}
    </div>
  );
}
