import { IconCopy } from "@/components/icons";
import { todoPlace } from "@/domain/duplicates";
import type { IsoDate, Todo, TodoList } from "@/domain/types";
import { cn } from "@/lib/cn";

interface DuplicatePromptProps {
  matches: Todo[];
  lists: TodoList[];
  today: IsoDate;
  /** 全局捕获窗口空间很矮，用一行紧凑布局 */
  compact?: boolean;
  creating?: boolean;
  onView: () => void;
  onCreateAnyway: () => void;
}

/**
 * 创建前发现同名未完成条目时的二选一提示：先让用户看已有的，也允许确实再记一条。
 * 默认聚焦「查看已有的」，误按回车不会直接造出重复条目。
 */
export function DuplicatePrompt({
  matches,
  lists,
  today,
  compact = false,
  creating = false,
  onView,
  onCreateAnyway,
}: DuplicatePromptProps) {
  const primary = matches[0];
  if (!primary) return null;

  const place = todoPlace(primary, lists, today);
  const extra = matches.length - 1;

  const viewButton = (
    <button
      autoFocus
      type="button"
      disabled={creating}
      onClick={onView}
      className={cn(
        "rounded-lg border border-ember/30 bg-ember-soft font-medium text-ember transition-colors hover:border-ember/70 disabled:cursor-default disabled:opacity-50",
        compact ? "px-2.5 py-1 text-[11.5px]" : "px-3.5 py-1.5 text-[12px]",
      )}
    >
      查看已有的
    </button>
  );

  const createButton = (
    <button
      type="button"
      disabled={creating}
      onClick={onCreateAnyway}
      className={cn(
        "rounded-lg border border-line bg-bg/30 text-ink-soft transition-colors hover:border-line-strong hover:text-ink disabled:cursor-default disabled:opacity-50",
        compact ? "px-2.5 py-1 text-[11.5px]" : "px-3.5 py-1.5 text-[12px]",
      )}
    >
      {creating ? "正在创建…" : "仍然创建"}
    </button>
  );

  if (compact) {
    return (
      <section
        aria-label="发现同名待办"
        aria-live="polite"
        className="anim-rise flex items-center justify-between gap-3 rounded-xl border border-ember/25 bg-surface px-3.5 py-2.5 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.35)]"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium text-ink">
            已有未完成的「{primary.title}」
          </p>
          <div className="mt-1.5 flex items-center gap-2 text-[11px] leading-none text-ink-soft">
            <span className="shrink-0 rounded-[4px] bg-bg px-1.5 py-0.5 ring-1 ring-line">
              {place.listName}
            </span>
            <span className="truncate">{place.when ?? "还没安排日期"}</span>
            {extra > 0 ? <span className="shrink-0 text-ink-faint">· 另有 {extra} 条同名</span> : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          <div className="flex items-center gap-1.5">
            {viewButton}
            {createButton}
          </div>
          <span className="text-[10px] leading-none text-ink-faint">Esc 返回修改</span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="发现同名待办"
      aria-live="polite"
      className="anim-rise mb-2 rounded-xl border border-ember/25 bg-surface p-3.5 shadow-[0_14px_36px_-24px_rgba(0,0,0,0.45)]"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-ember-soft text-ember"
        >
          <IconCopy className="size-3.5" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium leading-snug text-ink">
            已有未完成的「<span className="break-words">{primary.title}</span>」
          </p>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] leading-none text-ink-soft">
            <span className="rounded-[4px] bg-bg px-1.5 py-0.5 ring-1 ring-line">
              {place.listName}
            </span>
            <span>{place.when ?? "还没安排日期"}</span>
            {extra > 0 ? <span className="text-ink-faint">· 另有 {extra} 条同名</span> : null}
          </div>

          <p className="mt-2 text-[11.5px] leading-[1.55] text-ink-soft">
            是同一条待办，还是确实要再记一条？
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 pl-10">
        {viewButton}
        {createButton}
        <span className="ml-auto text-[10.5px] text-ink-faint">Esc 返回修改</span>
      </div>
    </section>
  );
}
