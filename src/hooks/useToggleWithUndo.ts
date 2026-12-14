import { useToggleTodo } from "@/data/queries";
import type { Todo } from "@/domain/types";
import { useUi } from "@/stores/ui";

/**
 * 完成一件并立刻给出撤销入口。
 * 误触在 todo 里太常见，撤销必须比二次确认轻。
 */
export function useToggleWithUndo() {
  const toggle = useToggleTodo();
  const toast = useUi((state) => state.toast);

  return (todo: Todo, done: boolean) => {
    toggle.mutate(
      { id: todo.id, done },
      {
        onSuccess: () => {
          if (!done) return;
          toast(`已完成「${todo.title}」`, {
            label: "撤销",
            run: () => toggle.mutate({ id: todo.id, done: false }),
          });
        },
      },
    );
  };
}
