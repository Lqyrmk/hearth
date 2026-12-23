import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { repo, type NewTodoInput, type TodoPatch } from "@/data/repo";
import { todayIso } from "@/domain/dates";
import { findOpenDuplicates } from "@/domain/duplicates";
import type { IsoDate, IsoInstant, Todo } from "@/domain/types";

export const qk = {
  lists: ["lists"] as const,
  open: ["todos", "open"] as const,
  done: ["todos", "done"] as const,
  heatmap: (from: IsoDate, to: IsoDate) => ["heatmap", from, to] as const,
};

export function useLists() {
  return useQuery({ queryKey: qk.lists, queryFn: () => repo.lists() });
}

export function useOpenTodos() {
  return useQuery({ queryKey: qk.open, queryFn: () => repo.openTodos() });
}

export function useDoneTodos() {
  return useQuery({ queryKey: qk.done, queryFn: () => repo.doneTodos() });
}

export function useHeatmap(from: IsoDate, to: IsoDate) {
  return useQuery({ queryKey: qk.heatmap(from, to), queryFn: () => repo.heatmap(from, to) });
}

/** 任何改动都会影响未完成列表与热力图，统一失效。 */
function useRefresh() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["todos"] });
    void queryClient.invalidateQueries({ queryKey: ["heatmap"] });
  };
}

export function useCreateTodo() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: NewTodoInput) => repo.create(input),
    onSettled: refresh,
  });
}

/**
 * 创建前查同名：每次都从数据库取最新的未完成条目和项目，
 * 因为全局捕获窗口隐藏时不会自动收到主窗口的改动。
 */
export function useDuplicateCheck() {
  const queryClient = useQueryClient();

  return useCallback(
    async (title: string) => {
      const [open, lists] = await Promise.all([
        queryClient.fetchQuery({
          queryKey: qk.open,
          queryFn: () => repo.openTodos(),
          staleTime: 0,
        }),
        queryClient.fetchQuery({
          queryKey: qk.lists,
          queryFn: () => repo.lists(),
          staleTime: 0,
        }),
      ]);

      return { matches: findOpenDuplicates(open, title), lists };
    },
    [queryClient],
  );
}

export function useUpdateTodo() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TodoPatch }) => repo.update(id, patch),
    onSettled: refresh,
  });
}

/** 完成 / 取消完成。先乐观地把条目从未完成列表里拿掉，失败回滚。 */
export function useToggleTodo() {
  const queryClient = useQueryClient();
  const refresh = useRefresh();

  return useMutation({
    mutationFn: ({
      id,
      done,
      completedOn,
    }: {
      id: string;
      done: boolean;
      completedOn?: IsoDate | null;
    }) => (done ? repo.complete(id, completedOn) : repo.uncomplete(id)),

    onMutate: async ({ id, done }) => {
      await queryClient.cancelQueries({ queryKey: qk.open });
      const previous = queryClient.getQueryData<Todo[]>(qk.open);

      if (done && previous) {
        queryClient.setQueryData<Todo[]>(
          qk.open,
          previous.filter((todo) => todo.id !== id),
        );
      }
      return { previous };
    },

    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(qk.open, context.previous);
    },

    onSettled: refresh,
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();
  const refresh = useRefresh();

  return useMutation({
    mutationFn: (id: string) => repo.remove(id),

    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: qk.open });
      const previous = queryClient.getQueryData<Todo[]>(qk.open);
      if (previous) {
        queryClient.setQueryData<Todo[]>(
          qk.open,
          previous.filter((todo) => todo.id !== id),
        );
      }
      return { previous };
    },

    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(qk.open, context.previous);
    },

    onSettled: refresh,
  });
}

export function useRestoreTodo() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => repo.restore(id),
    onSettled: refresh,
  });
}

/** 撤销「取消完成」：写回原来的完成日期和完成时间，不动热力图与已完成的排序。 */
export function useRestoreCompletion() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      id,
      completedOn,
      completedAt,
    }: {
      id: string;
      completedOn: IsoDate;
      completedAt: IsoInstant | null;
    }) => repo.restoreCompletion(id, completedOn, completedAt),
    onSettled: refresh,
  });
}

export function useSetScheduled() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, date }: { id: string; date: IsoDate | null }) =>
      repo.setScheduled(id, date),
    onSettled: refresh,
  });
}

export function useCreateList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => repo.createList(name),
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.lists }),
  });
}

/** 今天排进今天，用于行内「今天」按钮。 */
export function scheduleToday(id: string) {
  return repo.setScheduled(id, todayIso());
}
