import { useCallback } from "react";
import { completionPromptFor } from "@/domain/completion";
import { todayIso } from "@/domain/dates";
import type { IsoDate, Todo } from "@/domain/types";
import { useUi } from "@/stores/ui";

/**
 * 点「完成」前的统一入口：安排日或截止日早于今天时先弹窗问补记日期，
 * 由 CompletionDialog 写库。返回 true 表示已交给弹窗，调用方不要再直接完成。
 */
export function useRequestCompletion() {
  const askCompletion = useUi((state) => state.askCompletion);

  return useCallback(
    (todo: Todo, today: IsoDate = todayIso()): boolean => {
      const info = completionPromptFor(todo, today);
      if (!info) return false;

      askCompletion({
        todoId: todo.id,
        title: todo.title,
        today,
        backfillDate: info.backfillDate,
        overdue: info.overdue,
      });
      return true;
    },
    [askCompletion],
  );
}
