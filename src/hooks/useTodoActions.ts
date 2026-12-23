import { createContext, createElement, useContext, type ReactNode } from "react";
import type { NewTodoInput, TodoPatch } from "@/data/repo";
import {
  useCreateTodo,
  useDeleteTodo,
  useRestoreCompletion,
  useRestoreTodo,
  useSetScheduled,
  useToggleTodo,
  useUpdateTodo,
} from "@/data/queries";
import { formatMonthDay, todayIso } from "@/domain/dates";
import {
  resolveScheduleConflict,
  scheduleChange,
  type ConflictResolution,
} from "@/domain/schedule";
import type { IsoDate, Todo } from "@/domain/types";
import { useUi } from "@/stores/ui";

type TodoRef = Pick<Todo, "id" | "title">;
type CompletedTodo = Pick<Todo, "id" | "title" | "completedOn" | "completedAt">;

interface CompleteOptions {
  completedOn?: IsoDate | null;
  onSuccess?: () => void;
}

interface CreateOptions {
  onSuccess?: () => void;
}

/**
 * 待办动作的统一入口：写库、提示和撤销都在这里配对好。
 * 组件只描述「做了什么」，不再各自拼 toast 文案和反向操作。
 *
 * 只在 TodoActionsProvider 里实例化一次：列表分组在清空时会整体卸载，
 * 如果 mutation 挂在会被卸载的组件上，乐观更新后最后一次操作的 onSuccess 就丢了。
 */
function useTodoActionsImpl() {
  const toggle = useToggleTodo();
  const restoreCompletion = useRestoreCompletion();
  const remove = useDeleteTodo();
  const restore = useRestoreTodo();
  const setScheduled = useSetScheduled();
  const create = useCreateTodo();
  const update = useUpdateTodo();
  const toast = useUi((state) => state.toast);

  const undoPatch = (
    todo: TodoRef,
    patch: TodoPatch,
    key: string,
    label: string,
  ) => {
    update.mutate(
      { id: todo.id, patch },
      {
        onSuccess: () => {
          toast(`已撤销${label}修改「${todo.title}」`, { tone: "info", key });
        },
        onError: () => {
          toast(`没能撤销「${todo.title}」的${label}修改，请重试`, {
            tone: "error",
            key,
          });
        },
      },
    );
  };

  const undoComplete = (todo: TodoRef) => {
    const key = `todo:${todo.id}`;
    toggle.mutate(
      { id: todo.id, done: false },
      {
        onSuccess: () => {
          toast(`已撤销完成「${todo.title}」`, { tone: "info", key });
        },
        onError: () => {
          toast(`没能撤销「${todo.title}」，请重试`, { tone: "error", key });
        },
      },
    );
  };

  const completeTodo = (todo: TodoRef, options?: CompleteOptions) => {
    const today = todayIso();
    const completedOn = options?.completedOn ?? today;
    const key = `todo:${todo.id}`;
    const backfilled = completedOn !== today;
    const message = backfilled
      ? `已按 ${formatMonthDay(completedOn, today)} 补记完成「${todo.title}」`
      : `已完成「${todo.title}」`;

    toggle.mutate(
      { id: todo.id, done: true, completedOn },
      {
        onSuccess: () => {
          options?.onSuccess?.();
          toast(message, {
            tone: "success",
            key,
            action: { label: "撤销", run: () => undoComplete(todo) },
          });
        },
        onError: () => {
          toast(`没能完成「${todo.title}」，请再试一次`, { tone: "error", key });
        },
      },
    );
  };

  const undoUncomplete = (
    todo: TodoRef,
    snapshot: { completedOn: IsoDate | null; completedAt: string | null },
  ) => {
    const key = `todo:${todo.id}`;
    const completedOn = snapshot.completedOn ?? todayIso();
    restoreCompletion.mutate(
      {
        id: todo.id,
        completedOn,
        completedAt: snapshot.completedAt,
      },
      {
        onSuccess: () => {
          toast(`已撤销，恢复为已完成「${todo.title}」`, { tone: "info", key });
        },
        onError: () => {
          toast(`没能恢复「${todo.title}」为已完成，请重试`, {
            tone: "error",
            key,
          });
        },
      },
    );
  };

  const uncompleteTodo = (todo: CompletedTodo) => {
    const key = `todo:${todo.id}`;
    const snapshot = {
      completedOn: todo.completedOn,
      completedAt: todo.completedAt,
    };

    toggle.mutate(
      { id: todo.id, done: false },
      {
        onSuccess: () => {
          toast(`已恢复为未完成「${todo.title}」`, {
            tone: "info",
            key,
            action: { label: "撤销", run: () => undoUncomplete(todo, snapshot) },
          });
        },
        onError: () => {
          toast(`没能恢复「${todo.title}」，请再试一次`, { tone: "error", key });
        },
      },
    );
  };

  const undoRemove = (todo: TodoRef) => {
    const key = `todo:${todo.id}`;
    restore.mutate(todo.id, {
      onSuccess: () => {
        toast(`已恢复「${todo.title}」`, { tone: "info", key });
      },
      onError: () => {
        toast(`没能恢复「${todo.title}」，请再试一次`, { tone: "error", key });
      },
    });
  };

  const removeTodo = (todo: TodoRef) => {
    const key = `todo:${todo.id}`;
    remove.mutate(todo.id, {
      onSuccess: () => {
        toast(`已删除「${todo.title}」`, {
          tone: "info",
          key,
          action: { label: "撤销", run: () => undoRemove(todo) },
        });
      },
      onError: () => {
        toast(`没能删除「${todo.title}」，请再试一次`, { tone: "error", key });
      },
    });
  };

  const createTodo = (input: NewTodoInput, options?: CreateOptions) => {
    const title = input.title.trim();
    create.mutate(input, {
      onSuccess: (id) => {
        options?.onSuccess?.();

        const today = todayIso();
        const key = `todo:${id}`;
        const destination = input.scheduledFor
          ? input.scheduledFor === today
            ? "已添加到今天"
            : `已安排到 ${formatMonthDay(input.scheduledFor, today)}`
          : "已记到「全部」";

        toast(`${destination}「${title}」`, {
          tone: "success",
          key,
          action: {
            label: "撤销",
            run: () => {
              remove.mutate(id, {
                onSuccess: () => {
                  toast(`已撤销添加「${title}」`, { tone: "info", key });
                },
                onError: () => {
                  toast(`没能撤销添加「${title}」，请再试一次`, {
                    tone: "error",
                    key,
                  });
                },
              });
            },
          },
        });
      },
      onError: () => {
        toast(`没能创建「${title}」，请再试一次`, { tone: "error" });
      },
    });
  };

  /** 键盘 T：排进指定日，同时写入该日分组的位置。 */
  const scheduleToDay = (
    todo: Pick<Todo, "id" | "title" | "scheduledFor">,
    date: IsoDate,
  ) => {
    const key = `todo:${todo.id}`;
    const today = todayIso();

    if (todo.scheduledFor === date) {
      toast(`已经排在今天了「${todo.title}」`, { tone: "info", key });
      return;
    }

    const previous = todo.scheduledFor;
    const message =
      date === today
        ? `已排进今天「${todo.title}」`
        : `已安排到 ${formatMonthDay(date, today)}「${todo.title}」`;

    setScheduled.mutate(
      { id: todo.id, date },
      {
        onSuccess: () => {
          toast(message, {
            tone: "success",
            key,
            action: {
              label: "撤销",
              run: () => {
                setScheduled.mutate(
                  { id: todo.id, date: previous },
                  {
                    onSuccess: () => {
                      toast(
                        previous === null
                          ? `已撤销，取消安排「${todo.title}」`
                          : `已撤销，恢复原安排「${todo.title}」`,
                        { tone: "info", key },
                      );
                    },
                    onError: () => {
                      toast(`没能撤销「${todo.title}」的安排，请重试`, {
                        tone: "error",
                        key,
                      });
                    },
                  },
                );
              },
            },
          });
        },
        onError: () => {
          toast(`没能安排「${todo.title}」，请再试一次`, { tone: "error", key });
        },
      },
    );
  };

  /** 详情里的「安排到」：沿用补全截止日的规则，撤销时两个日期一起还原。 */
  const rescheduleTodo = (todo: Todo, next: IsoDate | null) => {
    const key = `todo:${todo.id}`;
    const today = todayIso();
    const patch = scheduleChange(todo, next);
    const previous: TodoPatch = {
      scheduledFor: todo.scheduledFor,
      dueAt: todo.dueAt,
    };
    const message =
      next === null
        ? `已取消安排「${todo.title}」`
        : next === today
          ? `已排进今天「${todo.title}」`
          : `已安排到 ${formatMonthDay(next, today)}「${todo.title}」`;

    update.mutate(
      { id: todo.id, patch },
      {
        onSuccess: () => {
          toast(message, {
            tone: "success",
            key,
            action: {
              label: "撤销",
              run: () => undoPatch(todo, previous, key, "安排"),
            },
          });
        },
        onError: () => {
          toast(`没能修改「${todo.title}」的安排，请重试`, { tone: "error", key });
        },
      },
    );
  };

  const setDueTodo = (
    todo: Pick<Todo, "id" | "title" | "dueAt">,
    next: IsoDate | null,
  ) => {
    const key = `todo:${todo.id}`;
    const today = todayIso();
    const message =
      next === null
        ? `已清除截止日「${todo.title}」`
        : `截止改为 ${formatMonthDay(next, today)}「${todo.title}」`;

    update.mutate(
      { id: todo.id, patch: { dueAt: next } },
      {
        onSuccess: () => {
          toast(message, {
            tone: "success",
            key,
            action: {
              label: "撤销",
              run: () => undoPatch(todo, { dueAt: todo.dueAt }, key, "截止日"),
            },
          });
        },
        onError: () => {
          toast(`没能修改「${todo.title}」的截止日，请重试`, {
            tone: "error",
            key,
          });
        },
      },
    );
  };

  const moveToList = (
    todo: Pick<Todo, "id" | "title" | "listId">,
    listId: string | null,
    listName: string | null,
  ) => {
    const key = `todo:${todo.id}`;
    const message = listName
      ? `已把「${todo.title}」移到「${listName}」`
      : `已把「${todo.title}」移出项目`;

    update.mutate(
      { id: todo.id, patch: { listId } },
      {
        onSuccess: () => {
          toast(message, {
            tone: "success",
            key,
            action: {
              label: "撤销",
              run: () => undoPatch(todo, { listId: todo.listId }, key, "项目"),
            },
          });
        },
        onError: () => {
          toast(`没能移动「${todo.title}」，请再试一次`, { tone: "error", key });
        },
      },
    );
  };

  const resolveConflictTodo = (todo: Todo, resolution: ConflictResolution) => {
    const patch = resolveScheduleConflict(todo, resolution);
    if (!patch) return;

    const key = `todo:${todo.id}`;
    const today = todayIso();
    const previous: TodoPatch = {
      scheduledFor: todo.scheduledFor,
      dueAt: todo.dueAt,
    };
    const message =
      resolution === "extend-due" && patch.dueAt
        ? `已把「${todo.title}」的截止顺延到 ${formatMonthDay(patch.dueAt, today)}`
        : patch.scheduledFor
          ? `已把「${todo.title}」提前到 ${formatMonthDay(patch.scheduledFor, today)}`
          : `已对齐「${todo.title}」的日期`;

    update.mutate(
      { id: todo.id, patch },
      {
        onSuccess: () => {
          toast(message, {
            tone: "success",
            key,
            action: {
              label: "撤销",
              run: () => undoPatch(todo, previous, key, "日期"),
            },
          });
        },
        onError: () => {
          toast(`没能对齐「${todo.title}」的日期，请重试`, {
            tone: "error",
            key,
          });
        },
      },
    );
  };

  return {
    isCreating: create.isPending,
    completeTodo,
    uncompleteTodo,
    removeTodo,
    createTodo,
    scheduleToDay,
    rescheduleTodo,
    setDueTodo,
    moveToList,
    resolveConflictTodo,
  };
}

type TodoActions = ReturnType<typeof useTodoActionsImpl>;

const TodoActionsContext = createContext<TodoActions | null>(null);

export function TodoActionsProvider({ children }: { children: ReactNode }) {
  const actions = useTodoActionsImpl();
  return createElement(TodoActionsContext.Provider, { value: actions }, children);
}

export function useTodoActions(): TodoActions {
  const actions = useContext(TodoActionsContext);
  if (!actions) throw new Error("useTodoActions must be used inside TodoActionsProvider");
  return actions;
}
