import type { MouseEvent } from "react";
import { Checkbox } from "@/components/Checkbox";
import { IconBookmark } from "@/components/icons";
import { completionBadge, dueTone, formatDueBadge } from "@/domain/due";
import { formatScheduledBadge } from "@/domain/schedule";
import type { IsoDate, Todo } from "@/domain/types";
import { cn } from "@/lib/cn";
import type { ProjectTagClass } from "@/lib/projectTag";

interface TodoRowProps {
  todo: Todo;
  today: IsoDate;
  selected: boolean;
  /** 项目书签；没有项目时为空，不占位。 */
  project?: { name: string; tagClass: ProjectTagClass } | null;
  onSelect: () => void;
  onToggle: (done: boolean) => void;
  onContextMenu: (event: MouseEvent<HTMLDivElement>) => void;
}

export function TodoRow({
  todo,
  today,
  selected,
  project,
  onSelect,
  onToggle,
  onContextMenu,
}: TodoRowProps) {
  const tone = dueTone(todo.dueAt, today);
  const completion =
    todo.status === "done" ? completionBadge(todo.completedOn, todo.dueAt) : null;

  return (
    <div
      role="button"
      tabIndex={-1}
      data-todo-id={todo.id}
      aria-haspopup="menu"
      onClick={onSelect}
      onContextMenu={onContextMenu}
      className={cn(
        "group flex cursor-default items-start gap-3 rounded-lg px-3 py-[9px] transition-colors duration-150",
        selected ? "bg-surface ring-1 ring-line" : "hover:bg-surface/55",
      )}
    >
      <Checkbox checked={todo.status === "done"} onChange={onToggle} label={todo.title} />

      <span
        className={cn(
          "line-clamp-2 min-w-0 flex-1 pt-px text-[13.5px] leading-[1.5] break-words",
          todo.status === "done" ? "text-ink-faint line-through decoration-line-strong" : "text-ink",
        )}
      >
        {todo.title}
      </span>

      <span className="flex shrink-0 items-start gap-2.5 pt-[3px]">
        {project ? (
          <span className="flex min-h-[18px] max-w-24 items-center gap-1.5">
            <IconBookmark
              className={cn("h-[10px] w-[7px] shrink-0", project.tagClass)}
              aria-hidden="true"
            />
            <span className="min-w-0 truncate text-[11.5px] tracking-[0.01em] text-ink-soft">
              {project.name}
            </span>
          </span>
        ) : null}

        <span className="flex items-center gap-1.5">
          {todo.status === "done" ? (
            completion ? (
              <span
                className={cn(
                  "rounded-[4px] px-1.5 text-[11px] leading-[18px] tracking-tight",
                  completion.tone === "late"
                    ? "bg-danger/10 text-danger"
                    : "bg-line/50 text-ink-soft",
                )}
              >
                {completion.label}
              </span>
            ) : null
          ) : (
            <>
              {todo.dueAt ? (
                <span
                  className={cn(
                    "tnum rounded-[4px] px-1.5 text-[11px] leading-[18px] tracking-tight",
                    tone === "overdue" && "bg-danger/10 text-danger",
                    tone === "today" && "bg-line font-medium text-ink",
                    tone === "upcoming" && "bg-line/25 text-ink-faint",
                  )}
                >
                  {formatDueBadge(todo.dueAt, today)}
                </span>
              ) : null}
              {todo.scheduledFor ? (
                <span className="tnum rounded-[4px] bg-line/30 px-1.5 text-[11px] leading-[18px] tracking-tight text-ink-soft">
                  {formatScheduledBadge(todo.scheduledFor, today)}
                </span>
              ) : null}
            </>
          )}
        </span>
      </span>
    </div>
  );
}
