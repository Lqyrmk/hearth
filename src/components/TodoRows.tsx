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
  const toggle = useToggleWithUndo();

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
        />
      ))}
    </>
  );
}
