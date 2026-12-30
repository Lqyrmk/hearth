import { useEffect, useMemo } from "react";
import { TodoRow } from "@/components/TodoRow";
import { useToggleWithUndo } from "@/hooks/useToggleWithUndo";
import type { IsoDate, Todo, TodoList } from "@/domain/types";
import { projectTagClass } from "@/lib/projectTag";
import { useUi } from "@/stores/ui";

interface TodoRowsProps {
  todos: Todo[];
  today: IsoDate;
  /** 项目书签和颜色映射的来源；不传时所有行都不显示项目标签。 */
  lists?: TodoList[];
}

export function TodoRows({ todos, today, lists }: TodoRowsProps) {
  const selectedId = useUi((state) => state.selectedId);
  const select = useUi((state) => state.select);
  const openDetail = useUi((state) => state.openDetail);
  const openContextMenu = useUi((state) => state.openContextMenu);
  const toggle = useToggleWithUndo();

  const projects = useMemo(
    () =>
      new Map(
        (lists ?? []).map((list, index) => [
          list.id,
          { name: list.name, tagClass: projectTagClass(index) },
        ]),
      ),
    [lists],
  );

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
          project={todo.listId ? (projects.get(todo.listId) ?? null) : null}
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
