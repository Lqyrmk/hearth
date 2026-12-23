import { useEffect, useRef, useState } from "react";
import { IconChevronRight } from "@/components/icons";
import { addDays, formatDue, formatLong, todayIso } from "@/domain/dates";
import type { IsoDate } from "@/domain/types";
import { cn } from "@/lib/cn";

interface DateFieldProps {
  label: string;
  value: IsoDate | null;
  onChange: (value: IsoDate | null) => void;
  /** 没有值时的说明文字 */
  placeholder?: string;
  allowClear?: boolean;
}

/** 快捷选项优先，精确日期靠原生选择器兜底。 */
export function DateField({
  label,
  value,
  onChange,
  placeholder = "未设置",
  allowClear = true,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const today = todayIso();

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const choose = (next: IsoDate | null) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-left text-[13.5px] transition-colors hover:border-line-strong focus-visible:border-ember/70",
          value ? "text-ink" : "text-ink-faint",
        )}
      >
        <span className="tnum truncate">
          {value ? `${formatDue(value, today)} · ${formatLong(value)}` : placeholder}
        </span>
        <IconChevronRight
          className={cn(
            "size-4 shrink-0 text-ink-faint transition-transform duration-150",
            open && "rotate-90",
          )}
        />
      </button>

      {open ? (
        <div className="anim-fade absolute left-0 top-[calc(100%+6px)] z-30 w-full min-w-[260px] rounded-xl border border-line bg-surface p-2 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.25)]">
          <div className="flex flex-wrap gap-1.5">
            <Preset onClick={() => choose(today)}>今天</Preset>
            <Preset onClick={() => choose(addDays(today, 1))}>明天</Preset>
            <Preset onClick={() => choose(addDays(today, 3))}>三天后</Preset>
            <Preset onClick={() => choose(addDays(today, 7))}>下周</Preset>
          </div>

          <div className="my-2 h-px bg-line" />

          <input
            type="date"
            value={value ?? ""}
            onChange={(event) => choose(event.target.value || null)}
            className="w-full rounded-md bg-transparent px-2.5 py-1.5 text-[13px] text-ink outline-none tnum [color-scheme:light] dark:[color-scheme:dark]"
            aria-label={`${label}：选择具体日期`}
          />

          {allowClear && value ? (
            <>
              <div className="my-2 h-px bg-line" />
              <button
                type="button"
                onClick={() => choose(null)}
                className="w-full rounded-md px-2.5 py-2 text-left text-[13px] text-ink-soft transition-colors hover:bg-ember-soft hover:text-ember"
              >
                清除
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Preset({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md px-2.5 py-1.5 text-[12.5px] text-ink-soft transition-colors hover:bg-ember-soft hover:text-ember"
    >
      {children}
    </button>
  );
}
