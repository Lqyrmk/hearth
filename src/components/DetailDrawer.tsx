import { useEffect, useState } from "react";
import { DateField } from "@/components/DateField";
import { IconClose, IconTrash } from "@/components/icons";
import {
  useDeleteTodo,
  useDoneTodos,
  useLists,
  useOpenTodos,
  useRestoreTodo,
  useSetScheduled,
  useToggleTodo,
  useUpdateTodo,
} from "@/data/queries";
import type { Todo } from "@/domain/types";
import { cn } from "@/lib/cn";
import { useUi } from "@/stores/ui";

export function DetailDrawer() {
  const detailId = useUi((state) => state.detailId);
  const openDetail = useUi((state) => state.openDetail);

  const { data: open = [] } = useOpenTodos();
  const { data: done = [] } = useDoneTodos();
  const todo = open.find((item) => item.id === detailId) ?? done.find((item) => item.id === detailId);

  useEffect(() => {
    if (!detailId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") openDetail(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailId, openDetail]);

  if (!todo) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="关闭详情"
        onClick={() => openDetail(null)}
        className="anim-fade absolute inset-0 bg-ink/15"
      />
      <aside
        key={todo.id}
        className="anim-drawer relative flex h-full w-[376px] flex-col border-l border-line bg-bg shadow-[-28px_0_64px_-36px_rgba(0,0,0,0.45)]"
      >
        <DetailBody todo={todo} onClose={() => openDetail(null)} />
      </aside>
    </div>
  );
}

function DetailBody({ todo, onClose }: { todo: Todo; onClose: () => void }) {
  const { data: lists = [] } = useLists();
  const update = useUpdateTodo();
  const setScheduled = useSetScheduled();
  const toggle = useToggleTodo();
  const remove = useDeleteTodo();
  const restore = useRestoreTodo();
  const toast = useUi((state) => state.toast);

  const [title, setTitle] = useState(todo.title);
  const [notes, setNotes] = useState(todo.notes ?? "");

  const commitTitle = () => {
    const value = title.trim();
    if (!value) {
      setTitle(todo.title);
      return;
    }
    if (value !== todo.title) update.mutate({ id: todo.id, patch: { title: value } });
  };

  const commitNotes = () => {
    const value = notes.trim() ? notes : null;
    if (value !== todo.notes) update.mutate({ id: todo.id, patch: { notes: value } });
  };

  const isDone = todo.status === "done";

  return (
    <>
      <header className="flex items-center justify-between px-5 pb-3 pt-4">
        <span className="text-[11px] font-medium text-ink-faint">{isDone ? "已完成" : "详情"}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="grid size-6 place-items-center rounded-md text-ink-faint transition-colors hover:bg-surface hover:text-ink"
        >
          <IconClose className="size-3.5" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-6">
        <textarea
          value={title}
          rows={2}
          spellCheck={false}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={commitTitle}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          className={cn(
            "w-full resize-none bg-transparent text-[16px] font-medium leading-[1.45] tracking-[-0.01em] outline-none",
            isDone ? "text-ink-faint line-through" : "text-ink",
          )}
        />

        <dl className="mt-5 flex flex-col gap-3">
          <Field label="安排到">
            <DateField
              label="安排到"
              value={todo.scheduledFor}
              placeholder="还没安排"
              onChange={(value) => setScheduled.mutate({ id: todo.id, date: value })}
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

        <div className="mt-6">
          <span className="text-[11px] font-medium text-ink-faint">备注</span>
          <textarea
            value={notes}
            rows={5}
            spellCheck={false}
            placeholder="补充上下文…"
            onChange={(event) => setNotes(event.target.value)}
            onBlur={commitNotes}
            className="mt-1.5 w-full resize-none rounded-md bg-surface/60 px-2.5 py-2 text-[12.5px] leading-[1.6] text-ink-soft outline-none transition-colors placeholder:text-ink-faint focus:bg-surface"
          />
        </div>
      </div>

      <footer className="flex items-center justify-between border-t border-line px-5 py-3">
        <button
          type="button"
          onClick={() => {
            toggle.mutate({ id: todo.id, done: !isDone });
            if (!isDone) onClose();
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
    </>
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
