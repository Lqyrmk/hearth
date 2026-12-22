import { create } from "zustand";
import { v7 as uuidv7 } from "uuid";
import type { IsoDate } from "@/domain/types";

export type ViewKey = "today" | "all" | "later" | "done" | "stats";

export interface Toast {
  id: string;
  message: string;
  action?: { label: string; run: () => void };
}

/** 完成已过安排日/截止日的条目时，等用户选「逾期完成」还是「正常完成」。 */
export interface CompletionPrompt {
  todoId: string;
  title: string;
  today: IsoDate;
  backfillDate: IsoDate;
  overdue: boolean;
}

interface UiState {
  view: ViewKey;
  setView: (view: ViewKey) => void;

  /** null = 全部项目 */
  listFilter: string | null;
  setListFilter: (listId: string | null) => void;

  /** 键盘光标：高亮哪一行 */
  selectedId: string | null;
  select: (id: string | null) => void;

  /** 详情抽屉打开的是哪一条（与光标分离，J/K 移动不会弹抽屉） */
  detailId: string | null;
  openDetail: (id: string | null) => void;

  /** 跳到「全部」并打开某条待办，用于同名提示里的「查看已有的」 */
  revealTodo: (id: string) => void;

  /** 当前视图里可见的行，供 J/K 导航使用 */
  visibleIds: string[];
  setVisibleIds: (ids: string[]) => void;

  /** 非空时弹窗询问完成日期；弹窗开着时全局快捷键让位 */
  completionPrompt: CompletionPrompt | null;
  askCompletion: (prompt: CompletionPrompt) => void;
  dismissCompletion: () => void;

  toasts: Toast[];
  toast: (message: string, action?: Toast["action"]) => void;
  dismissToast: (id: string) => void;
}

const TOAST_TTL = 5200;

function sameIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

export const useUi = create<UiState>((set) => ({
  view: "today",
  setView: (view) => set({ view, selectedId: null, detailId: null }),

  listFilter: null,
  setListFilter: (listFilter) => set({ listFilter, selectedId: null }),

  selectedId: null,
  select: (selectedId) => set({ selectedId }),

  detailId: null,
  openDetail: (detailId) => set({ detailId }),

  revealTodo: (id) =>
    set({ view: "all", listFilter: null, selectedId: id, detailId: id }),

  visibleIds: [],
  setVisibleIds: (ids) =>
    set((state) => (sameIds(state.visibleIds, ids) ? state : { visibleIds: ids })),

  completionPrompt: null,
  askCompletion: (completionPrompt) => set({ completionPrompt }),
  dismissCompletion: () => set({ completionPrompt: null }),

  toasts: [],

  toast: (message, action) => {
    const id = uuidv7();
    set((state) => ({ toasts: [...state.toasts, { id, message, action }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
    }, TOAST_TTL);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}));
