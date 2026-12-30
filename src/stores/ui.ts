import { create } from "zustand";
import { v7 as uuidv7 } from "uuid";
import type { IsoDate } from "@/domain/types";

export type ViewKey = "today" | "all" | "later" | "done" | "stats";

export type ToastTone = "success" | "info" | "error";

export interface ToastAction {
  label: string;
  run: () => void | Promise<void>;
}

export interface Toast {
  id: string;
  /** 同一个 key 的新提示会替换旧提示，避免同一待办的撤销快照过期。 */
  key?: string;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
  durationMs: number;
}

export interface ToastOptions {
  tone?: ToastTone;
  action?: ToastAction;
  key?: string;
  durationMs?: number;
}

/** 列表行右键菜单：记下哪一条以及在视口哪个位置打开。 */
export interface ContextMenuState {
  todoId: string;
  x: number;
  y: number;
}

/** 完成已过安排日/截止日的条目时，等用户选「逾期完成」还是「正常完成」。 */
export interface CompletionPrompt {
  todoId: string;
  title: string;
  today: IsoDate;
  backfillDate: IsoDate;
  overdue: boolean;
}

/** 项目弹窗：listId 为 null 时是新建，否则编辑对应项目。 */
export interface ProjectEditorState {
  listId: string | null;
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

  /** 非空时在指定位置显示待办操作菜单 */
  contextMenu: ContextMenuState | null;
  openContextMenu: (todoId: string, x: number, y: number) => void;
  closeContextMenu: () => void;

  /** 非空时弹窗询问完成日期；弹窗开着时全局快捷键让位 */
  completionPrompt: CompletionPrompt | null;
  askCompletion: (prompt: CompletionPrompt) => void;
  dismissCompletion: () => void;

  /** 非空时显示新建 / 编辑项目弹窗；弹窗开着时全局快捷键让位 */
  projectEditor: ProjectEditorState | null;
  openProjectEditor: (listId: string | null) => void;
  closeProjectEditor: () => void;

  toasts: Toast[];
  toast: (message: string, options?: ToastOptions) => void;
  dismissToast: (id: string) => void;
}

const MAX_TOASTS = 3;
const DEFAULT_DURATION: Record<ToastTone, number> = {
  success: 6000,
  info: 6000,
  error: 8000,
};

function sameIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

export const useUi = create<UiState>((set) => ({
  view: "today",
  setView: (view) => set({ view, selectedId: null, detailId: null, contextMenu: null }),

  listFilter: null,
  setListFilter: (listFilter) => set({ listFilter, selectedId: null, contextMenu: null }),

  selectedId: null,
  select: (selectedId) => set({ selectedId, contextMenu: null }),

  detailId: null,
  openDetail: (detailId) => set({ detailId, contextMenu: null }),

  revealTodo: (id) =>
    set({ view: "all", listFilter: null, selectedId: id, detailId: id, contextMenu: null }),

  visibleIds: [],
  setVisibleIds: (ids) =>
    set((state) => (sameIds(state.visibleIds, ids) ? state : { visibleIds: ids })),

  contextMenu: null,
  openContextMenu: (todoId, x, y) => set({ contextMenu: { todoId, x, y }, selectedId: todoId }),
  closeContextMenu: () => set({ contextMenu: null }),

  completionPrompt: null,
  askCompletion: (completionPrompt) => set({ completionPrompt }),
  dismissCompletion: () => set({ completionPrompt: null }),

  projectEditor: null,
  openProjectEditor: (listId) => set({ projectEditor: { listId }, contextMenu: null }),
  closeProjectEditor: () => set({ projectEditor: null }),

  toasts: [],

  toast: (message, options) => {
    const id = uuidv7();
    const tone = options?.tone ?? "info";
    const next: Toast = {
      id,
      key: options?.key,
      message,
      tone,
      action: options?.action,
      durationMs: options?.durationMs ?? DEFAULT_DURATION[tone],
    };
    set((state) => {
      const kept = options?.key
        ? state.toasts.filter((toast) => toast.key !== options.key)
        : state.toasts;
      return { toasts: [...kept, next].slice(-MAX_TOASTS) };
    });
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}));
