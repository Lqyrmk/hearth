import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { qk } from "@/data/queries";
import { todayIso } from "@/domain/dates";
import type { Todo } from "@/domain/types";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { useTodoActions } from "@/hooks/useTodoActions";
import { useUi } from "@/stores/ui";

/**
 * 全局键盘导航（列表里不用鼠标也能走完一天）。
 * 输入框聚焦时全部让位，避免抢字。
 */
export function useGlobalKeys() {
  const queryClient = useQueryClient();
  const requestCompletion = useRequestCompletion();
  const { completeTodo, uncompleteTodo, scheduleToDay, removeTodo } = useTodoActions();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) {
          return;
        }
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const state = useUi.getState();

      // 完成日期弹窗开着时，键盘只交给弹窗（按钮、Esc 取消）。
      if (state.completionPrompt) return;

      // 项目弹窗开着时，键盘交给弹窗（输入、选色、按钮、Esc 关闭）。
      if (state.projectEditor) return;

      // 右键菜单开着时，键盘交给菜单（方向键、Enter、Esc）。
      if (state.contextMenu) return;

      // 详情抽屉开着时，键盘交给抽屉：不要隔着它改动背后的列表
      if (state.detailId) return;

      const ids = state.visibleIds;
      const index = state.selectedId ? ids.indexOf(state.selectedId) : -1;

      const move = (to: number) => {
        const id = ids[Math.max(0, Math.min(to, ids.length - 1))];
        if (id) state.select(id);
      };

      const lookup = (id: string): { todo: Todo; done: boolean } | null => {
        const open = queryClient.getQueryData<Todo[]>(qk.open) ?? [];
        const openTodo = open.find((item) => item.id === id);
        if (openTodo) return { todo: openTodo, done: false };

        const done = queryClient.getQueryData<Todo[]>(qk.done) ?? [];
        const doneTodo = done.find((item) => item.id === id);
        if (doneTodo) return { todo: doneTodo, done: true };

        return null;
      };

      // Shift+F10 或菜单键：在选中行的下方打开同一套操作菜单。
      if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
        const id = state.selectedId;
        if (!id || !lookup(id)) return;

        event.preventDefault();
        const row = document.querySelector<HTMLElement>(`[data-todo-id="${id}"]`);
        if (row) {
          const rect = row.getBoundingClientRect();
          state.openContextMenu(id, Math.round(rect.left + 28), Math.round(rect.bottom - 6));
        } else {
          state.openContextMenu(id, window.innerWidth / 2, window.innerHeight / 2);
        }
        return;
      }

      switch (event.key) {
        case "j": {
          if (!ids.length) break;
          move(index < 0 ? 0 : index + 1);
          event.preventDefault();
          break;
        }
        case "k": {
          if (!ids.length) break;
          move(index < 0 ? ids.length - 1 : index - 1);
          event.preventDefault();
          break;
        }
        case "Enter": {
          if (state.selectedId) {
            state.openDetail(state.selectedId);
            event.preventDefault();
          }
          break;
        }
        case " ": {
          if (!state.selectedId) break;
          const hit = lookup(state.selectedId);
          if (!hit) break;

          // 已过安排日/截止日：先弹窗问完成日期，确认后由弹窗完成并给撤销提示。
          if (!hit.done && requestCompletion(hit.todo, todayIso())) {
            event.preventDefault();
            break;
          }

          if (hit.done) {
            uncompleteTodo(hit.todo);
          } else {
            completeTodo(hit.todo, { completedOn: todayIso() });
          }
          event.preventDefault();
          break;
        }
        case "t": {
          if (!state.selectedId) break;
          const hit = lookup(state.selectedId);
          if (!hit || hit.done) break;
          scheduleToDay(hit.todo, todayIso());
          event.preventDefault();
          break;
        }
        case "Backspace":
        case "Delete": {
          if (!state.selectedId) break;
          const hit = lookup(state.selectedId);
          if (!hit) break;

          removeTodo(hit.todo);
          event.preventDefault();
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    queryClient,
    completeTodo,
    uncompleteTodo,
    requestCompletion,
    scheduleToDay,
    removeTodo,
  ]);
}
