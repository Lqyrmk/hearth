import { useRef, useState } from "react";
import { DuplicatePrompt } from "@/components/DuplicatePrompt";
import { IconPlus } from "@/components/icons";
import { useCreateTodo, useDuplicateCheck } from "@/data/queries";
import { todayIso } from "@/domain/dates";
import type { IsoDate, Todo, TodoList } from "@/domain/types";
import { useUi } from "@/stores/ui";

interface QuickAddProps {
  /** 新条目默认排进哪一天；null 表示不排 */
  scheduledFor: IsoDate | null;
  listId?: string | null;
  placeholder?: string;
}

interface PendingDuplicate {
  title: string;
  matches: Todo[];
  lists: TodoList[];
}

export function QuickAdd({
  scheduledFor,
  listId = null,
  placeholder = "记一件要做的事…",
}: QuickAddProps) {
  const [title, setTitle] = useState("");
  const [duplicate, setDuplicate] = useState<PendingDuplicate | null>(null);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  /** 输入变化或新一轮提交都会让旧的异步查重结果作废 */
  const sequenceRef = useRef(0);

  const checkDuplicates = useDuplicateCheck();
  const create = useCreateTodo();
  const toast = useUi((state) => state.toast);
  const today = todayIso();

  const createTodo = (value: string) => {
    create.mutate(
      { title: value, scheduledFor, listId },
      {
        onSuccess: () => {
          sequenceRef.current += 1;
          setTitle("");
          setDuplicate(null);
          setChecking(false);
          requestAnimationFrame(() => inputRef.current?.focus());
        },
        onError: () => {
          toast(`没能创建「${value}」，请再试一次`);
        },
      },
    );
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = title.trim();
    if (!value || checking || create.isPending) return;

    // 已经提示过同名，用户又在输入框里按了回车：按更安全的默认项处理。
    if (duplicate) {
      viewExisting();
      return;
    }

    const sequence = ++sequenceRef.current;
    setChecking(true);
    try {
      const { matches, lists } = await checkDuplicates(value);
      if (sequence !== sequenceRef.current) return;

      if (matches.length > 0) {
        setDuplicate({ title: value, matches, lists });
        return;
      }
      createTodo(value);
    } catch {
      if (sequence === sequenceRef.current) {
        toast("没能检查同名待办，请再试一次");
      }
    } finally {
      if (sequence === sequenceRef.current) setChecking(false);
    }
  };

  const viewExisting = () => {
    const pending = duplicate;
    const target = pending?.matches[0];
    if (!pending || !target) return;

    sequenceRef.current += 1;
    setTitle("");
    setDuplicate(null);
    setChecking(false);
    useUi.getState().revealTodo(target.id);
  };

  const createAnyway = () => {
    if (!duplicate || create.isPending) return;
    createTodo(duplicate.title);
  };

  const dismissDuplicate = () => {
    if (create.isPending) return;
    sequenceRef.current += 1;
    setDuplicate(null);
    setChecking(false);
    requestAnimationFrame(() => {
      const input = inputRef.current;
      input?.focus();
      input?.setSelectionRange(input.value.length, input.value.length);
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (!duplicate) return;
    // 提示打开时不要触发列表快捷键（J/K/Space 等）。
    event.stopPropagation();
    if (event.key !== "Escape") return;
    event.preventDefault();
    dismissDuplicate();
  };

  return (
    <form onSubmit={submit} onKeyDown={handleKeyDown} className="px-3 pb-2 pt-1">
      {duplicate ? (
        <DuplicatePrompt
          matches={duplicate.matches}
          lists={duplicate.lists}
          today={today}
          creating={create.isPending}
          onView={viewExisting}
          onCreateAnyway={createAnyway}
        />
      ) : null}

      <label className="flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2 transition-colors focus-within:border-line-strong">
        <IconPlus className="size-3.5 shrink-0 text-ink-faint" />
        <input
          ref={inputRef}
          value={title}
          disabled={create.isPending}
          onChange={(event) => {
            sequenceRef.current += 1;
            setTitle(event.target.value);
            setDuplicate(null);
            setChecking(false);
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-faint disabled:opacity-60"
          spellCheck={false}
        />
        <kbd className="rounded border border-line px-1.5 py-px text-[10px] text-ink-faint">
          {checking || create.isPending ? "…" : "⏎"}
        </kbd>
      </label>
    </form>
  );
}
