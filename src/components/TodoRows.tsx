import { useEffect } from "react";
import { TodoRow } from "@/components/TodoRow";
import { useToggleWithUndo } from "@/hooks/useToggleWithUndo";
import type { IsoDate, Todo } from "@/domain/types";
import { useUi } from "@/stores/ui";

interface TodoRowsProps {
  todos: Todo[];
  today: IsoDate;
  listNames?: Map<string, string>;
}

export function TodoRows({ todos, today, listNames }: TodoRowsProps) {
  const selectedId = useUi((state) => state.selectedId);
  const select = useUi((state) => state.select);
  const openDetail = useUi((state) => state.openDetail);
  const openContextMenu = useUi((state) => state.openContextMenu);
  const toggle = useToggleWithUndo();

  // 从同名提示点「查看已有的」跳过来时，把选中的那一条滚进视野。
  useEffect(() => {
    if (!selectedId) return;
    const row = document.querySelector<HTMLElement>(`[data-todo-id="${selectedId}"]`);
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId, todos]);

  return (
    <>
      {todos.map((todo) => (
        <TodoRow
          key={todo.id}
          todo={todo}
          today={today}
          selected={selectedId === todo.id}
          listName={listNames && todo.listId ? (listNames.get(todo.listId) ?? null) : null}
          onSelect={() => {
            select(todo.id);
            openDetail(todo.id);
          }}
          onToggle={(done) => toggle(todo, done)}
          onContextMenu={(event) => {
            event.preventDefault();
            openContextMenu(todo.id, event.clientX, event.clientY);
          }}
        />
      ))}
    </>
  );
}
