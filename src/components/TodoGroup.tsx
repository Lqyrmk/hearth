import { useState, type ReactNode } from "react";
import { IconChevronRight } from "@/components/icons";
import { cn } from "@/lib/cn";

interface TodoGroupProps {
  title: string;
  count: number;
  children: ReactNode;
  /** 折叠的现实说明，比如「以前安排过但没做完」 */
  hint?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
}

export function TodoGroup({
  title,
  count,
  children,
  hint,
  collapsible = false,
  defaultOpen = true,
}: TodoGroupProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (count === 0) return null;

  const label = (
    <>
      {collapsible ? (
        <IconChevronRight
          className={cn(
            "size-3 shrink-0 text-ink-faint transition-transform duration-150",
            open && "rotate-90",
          )}
        />
      ) : null}
      <span className="text-[11.5px] font-medium text-ink-faint">{title}</span>
      <span className="tnum text-[11px] text-ink-faint/70">{count}</span>
      {hint ? <span className="text-[11px] text-ink-faint/60">{hint}</span> : null}
    </>
  );

  return (
    <section className="mb-6 last:mb-0">
      <header className="mb-1 flex items-center gap-2 px-3">
        {collapsible ? (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            className="flex min-w-0 items-center gap-2 rounded-sm text-left"
          >
            {label}
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-2">{label}</div>
        )}
        <span className="h-px flex-1 bg-line" aria-hidden />
      </header>

      {!collapsible || open ? <div className="flex flex-col">{children}</div> : null}
    </section>
  );
}
