import { useState } from "react";
import { IconPlus } from "@/components/icons";
import { useCreateTodo } from "@/data/queries";
import type { IsoDate } from "@/domain/types";

interface QuickAddProps {
  /** 新条目默认排进哪一天；null 表示不排 */
  scheduledFor: IsoDate | null;
  listId?: string | null;
  placeholder?: string;
}

export function QuickAdd({
  scheduledFor,
  listId = null,
  placeholder = "记一件要做的事…",
}: QuickAddProps) {
  const [title, setTitle] = useState("");
  const create = useCreateTodo();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = title.trim();
    if (!value) return;

    create.mutate({ title: value, scheduledFor, listId });
    setTitle("");
  };

  return (
    <form onSubmit={submit} className="px-3 pb-2 pt-1">
      <label className="flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2 transition-colors focus-within:border-line-strong">
        <IconPlus className="size-3.5 shrink-0 text-ink-faint" />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-faint"
          spellCheck={false}
        />
        <kbd className="rounded border border-line px-1.5 py-px text-[10px] text-ink-faint">⏎</kbd>
      </label>
    </form>
  );
}
