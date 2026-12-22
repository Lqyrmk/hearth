import { useEffect, useRef, useState } from "react";
import { DateField } from "@/components/DateField";
import { IconClose, IconTrash } from "@/components/icons";
import {
  useDeleteTodo,
  useDoneTodos,
  useLists,
  useOpenTodos,
  useRestoreTodo,
  useToggleTodo,
  useUpdateTodo,
} from "@/data/queries";
import { formatMonthDay, todayIso } from "@/domain/dates";
import {
  resolveScheduleConflict,
  scheduleChange,
  scheduleConflict,
  type ConflictResolution,
} from "@/domain/schedule";
import type { Todo } from "@/domain/types";
import { useRequestCompletion } from "@/hooks/useRequestCompletion";
import { cn } from "@/lib/cn";
import { useUi } from "@/stores/ui";

export function DetailDrawer() {
  const detailId = useUi((state) => state.detailId);
  const openDetail = useUi((state) => state.openDetail);

  const { data: open = [] } = useOpenTodos();
  const { data: done = [] } = useDoneTodos();
  const todo = open.find((item) => item.id === detailId) ?? done.find((item) => item.id === detailId);

  if (!todo) return null;

  return <DetailBody key={todo.id} todo={todo} onClose={() => openDetail(null)} />;
}

function DetailBody({ todo, onClose }: { todo: Todo; onClose: () => void }) {
  const { data: lists = [] } = useLists();
  const update = useUpdateTodo();
  const toggle = useToggleTodo();
  const requestCompletion = useRequestCompletion();
  const remove = useDeleteTodo();
  const restore = useRestoreTodo();
  const toast = useUi((state) => state.toast);

  const [title, setTitle] = useState(todo.title);
  const [notes, setNotes] = useState(todo.notes ?? "");
  // 记住最后一次提交的值：失焦、关闭按钮、Esc 都走同一套去重逻辑，不会重复写库。
  const committedTitle = useRef(todo.title);
  const committedNotes = useRef(todo.notes ?? "");
  const skipTitleBlur = useRef(false);
  const skipNotesBlur = useRef(false);

  const commitTitle = () => {
    const value = title.trim();
    if (!value) {
      setTitle(committedTitle.current);
      return;
    }
    if (title !== value) setTitle(value);
    if (value === committedTitle.current) return;
    committedTitle.current = value;
    update.mutate({ id: todo.id, patch: { title: value } });
  };

  const commitNotes = () => {
    const value = notes.trim() ? notes : null;
    const saved = value ?? "";
    if (saved === committedNotes.current) return;
    committedNotes.current = saved;
    if (value === null) setNotes("");
    update.mutate({ id: todo.id, patch: { notes: value } });
  };

  /** 关闭抽屉前主动提交尚未失焦的草稿，避免点遮罩/按 Esc 时丢字。 */
  const flushDrafts = () => {
    if (skipTitleBlur.current) {
      skipTitleBlur.current = false;
      setTitle(committedTitle.current);
    } else {
      commitTitle();
    }
    if (skipNotesBlur.current) {
      skipNotesBlur.current = false;
      setNotes(committedNotes.current);
    } else {
      commitNotes();
    }
  };

  const handleClose = () => {
    flushDrafts();
    onClose();
  };

  const closeRef = useRef(handleClose);
  closeRef.current = handleClose;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      closeRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isDone = todo.status === "done";
  const today = todayIso();
  const conflict = scheduleConflict(todo);

  const resolveConflict = (resolution: ConflictResolution) => {
    const patch = resolveScheduleConflict(todo, resolution);
    if (patch) update.mutate({ id: todo.id, patch });
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="关闭详情"
        onClick={handleClose}
        className="anim-fade absolute inset-0 bg-ink/15"
      />
      <aside className="anim-drawer relative flex h-full w-[376px] flex-col border-l border-line bg-bg shadow-[-28px_0_64px_-36px_rgba(0,0,0,0.45)]">
        <header className="flex items-center justify-between px-5 pb-3 pt-4">
          <span className="text-[11px] font-medium text-ink-faint">
            {isDone ? "已完成" : "详情"}
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="关闭"
            className="grid size-6 place-items-center rounded-md text-ink-faint transition-colors hover:bg-surface hover:text-ink"
          >
            <IconClose className="size-3.5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 pb-6">
          <div className="mb-5">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <label htmlFor="todo-title" className="text-[11px] font-medium text-ink-faint">
                标题
              </label>
              <span className="text-[10px] text-ink-faint">Enter 保存 · Esc 取消</span>
            </div>
            <textarea
              id="todo-title"
              value={title}
              rows={2}
              spellCheck={false}
              aria-label="标题"
              placeholder="要做什么…"
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => {
                if (skipTitleBlur.current) {
                  skipTitleBlur.current = false;
                  return;
                }
                commitTitle();
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  skipTitleBlur.current = true;
                  setTitle(committedTitle.current);
                  event.currentTarget.blur();
                  return;
                }
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
              className={cn(
                "w-full resize-none rounded-lg border border-line bg-surface/60 px-3 py-2 text-[15.5px] font-medium leading-[1.5] tracking-[-0.01em] outline-none transition-colors placeholder:text-ink-faint hover:border-line-strong focus:border-ember/70 focus:bg-surface focus:ring-2 focus:ring-ember/15",
                isDone ? "text-ink-faint line-through" : "text-ink",
              )}
            />
          </div>

          <div className="flex flex-col gap-3">
            <dl className="flex flex-col gap-3">
              <Field label="安排到">
                <DateField
                  label="安排到"
                  value={todo.scheduledFor}
                  placeholder="还没安排"
                  onChange={(value) =>
                    update.mutate({ id: todo.id, patch: scheduleChange(todo, value) })
                  }
                />
              </Field>

              <Field label="截止">
                <DateField
                  label="截止"
                  value={todo.dueAt}
                  placeholder="没有截止日"
                  onChange={(value) => update.mutate({ id: todo.id, patch: { dueAt: value } })}
                />
              </Field>
            </dl>

            {conflict ? (
              <section
                aria-label="日期提醒"
                className="rounded-lg border border-ember/20 bg-ember-soft/60 px-3 py-2.5"
              >
                <p className="text-[11.5px] font-medium text-ink">安排日晚于截止日</p>
                <p className="mt-0.5 text-[11.5px] leading-[1.55] text-ink-soft">
                  安排 {formatMonthDay(conflict.scheduledFor, today)}，截止{" "}
                  {formatMonthDay(conflict.dueAt, today)}。截止会先到，可以顺手对齐：
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => resolveConflict("extend-due")}
                    className="rounded-md border border-ember/25 bg-surface px-2 py-1 text-[11.5px] font-medium text-ember transition-colors hover:border-ember/50 hover:bg-ember-soft"
                  >
                    顺延截止到 {formatMonthDay(conflict.scheduledFor, today)}
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveConflict("advance-schedule")}
                    className="rounded-md px-2 py-1 text-[11.5px] text-ink-soft transition-colors hover:bg-surface hover:text-ink"
                  >
                    提前安排到 {formatMonthDay(conflict.dueAt, today)}
                  </button>
                </div>
              </section>
            ) : null}

            <dl>
              <Field label="项目">
                <select
                  value={todo.listId ?? ""}
                  onChange={(event) =>
                    update.mutate({ id: todo.id, patch: { listId: event.target.value || null } })
                  }
                  className="w-full appearance-none rounded-md border border-line bg-surface px-2.5 py-1.5 text-[12.5px] text-ink outline-none transition-colors hover:border-line-strong"
                >
                  <option value="">未分类</option>
                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.name}
                    </option>
                  ))}
                </select>
              </Field>
            </dl>
          </div>

          <div className="mt-6">
            <label htmlFor="todo-notes" className="text-[11px] font-medium text-ink-faint">
              备注
            </label>
            <textarea
              id="todo-notes"
              value={notes}
              rows={5}
              spellCheck={false}
              aria-label="备注"
              placeholder="补充上下文…"
              onChange={(event) => setNotes(event.target.value)}
              onBlur={() => {
                if (skipNotesBlur.current) {
                  skipNotesBlur.current = false;
                  return;
                }
                commitNotes();
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  skipNotesBlur.current = true;
                  setNotes(committedNotes.current);
                  event.currentTarget.blur();
                }
              }}
              className="mt-1.5 w-full resize-none rounded-md bg-surface/60 px-2.5 py-2 text-[12.5px] leading-[1.6] text-ink-soft outline-none transition-colors placeholder:text-ink-faint focus:bg-surface"
            />
          </div>
        </div>

        <footer className="flex items-center justify-between border-t border-line px-5 py-3">
          <button
            type="button"
            onClick={() => {
              flushDrafts();
              if (isDone) {
                toggle.mutate({ id: todo.id, done: false });
                return;
              }
              // 已过安排日/截止日：弹窗选完日期后由 CompletionDialog 完成并关抽屉。
              if (requestCompletion(todo, today)) return;
              toggle.mutate(
                { id: todo.id, done: true, completedOn: today },
                { onSuccess: onClose },
              );
            }}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
              isDone
                ? "text-ink-soft hover:bg-surface hover:text-ink"
                : "bg-ember text-white hover:brightness-105",
            )}
          >
            {isDone ? "标记未完成" : "标记完成"}
          </button>

          <button
            type="button"
            aria-label="删除"
            onClick={() => {
              remove.mutate(todo.id);
              onClose();
              toast(`已删除「${todo.title}」`, {
                label: "撤销",
                run: () => restore.mutate(todo.id),
              });
            }}
            className="grid size-7 place-items-center rounded-md text-ink-faint transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <IconTrash className="size-3.5" />
          </button>
        </footer>
      </aside>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[56px_1fr] items-center gap-2">
      <dt className="text-[11.5px] text-ink-faint">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
