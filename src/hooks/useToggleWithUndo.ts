import { todayIso } from "@/domain/dates";
import type { Todo } from "@/domain/types";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { useTodoActions } from "@/hooks/useTodoActions";

/**
 * 完成一件并立刻给出撤销入口。
 * 误触在 todo 里太常见，撤销必须比二次确认轻。
 * 若安排日/截止日已过，先弹窗询问补记日期，完成与撤销提示交给弹窗。
 */
export function useToggleWithUndo() {
  const { completeTodo, uncompleteTodo } = useTodoActions();
  const requestCompletion = useRequestCompletion();

  return (todo: Todo, done: boolean) => {
    if (done) {
      const today = todayIso();
      if (requestCompletion(todo, today)) return;
      completeTodo(todo, { completedOn: today });
      return;
    }

    uncompleteTodo(todo);
  };
}
