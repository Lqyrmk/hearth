import { create } from "zustand";
import { v7 as uuidv7 } from "uuid";

export type ViewKey = "today" | "all" | "later" | "done" | "stats";

export interface Toast {
  id: string;
  message: string;
  action?: { label: string; run: () => void };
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

  /** 当前视图里可见的行，供 J/K 导航使用 */
  visibleIds: string[];
  setVisibleIds: (ids: string[]) => void;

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

  visibleIds: [],
  setVisibleIds: (ids) =>
    set((state) => (sameIds(state.visibleIds, ids) ? state : { visibleIds: ids })),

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
