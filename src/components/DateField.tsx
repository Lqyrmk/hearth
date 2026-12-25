import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  IconCalendar,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
} from "@/components/icons";
import {
  formatMonthLabel,
  monthGrid,
  moveCalendarDate,
  startOfMonth,
  type CalendarMoveKey,
} from "@/domain/calendar";
import { addDays, formatFieldDate, formatLong, todayIso } from "@/domain/dates";
import { placePopover, type PopoverPosition } from "@/domain/popover";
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

interface AnchorRect {
  left: number;
  top: number;
  bottom: number;
  width: number;
}

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"] as const;
const CALENDAR_KEYS = new Set<string>([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);
const POPOVER_MIN_WIDTH = 304;

function isCalendarMoveKey(key: string): key is CalendarMoveKey {
  return CALENDAR_KEYS.has(key);
}

/**
 * 自绘日期选择器：触发器 + 浮层月历（不使用原生 input[type=date]）。
 * 选择结果仍只通过 onChange 交给调用方，补截止日、冲突提示和撤销都留在动作层。
 */
export function DateField({
  label,
  value,
  onChange,
  placeholder = "未设置",
  allowClear = true,
}: DateFieldProps) {
  const today = todayIso();
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<IsoDate>(() => startOfMonth(value ?? today));
  const [focusDate, setFocusDate] = useState<IsoDate>(() => value ?? today);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const popoverWidth = anchor
    ? Math.min(
        Math.max(anchor.width, POPOVER_MIN_WIDTH),
        Math.max(240, window.innerWidth - 16),
      )
    : POPOVER_MIN_WIDTH;

  const closePopover = (restoreFocus: boolean) => {
    setOpen(false);
    setAnchor(null);
    setPosition(null);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  };

  const openPopover = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const initial = value ?? todayIso();
    setFocusDate(initial);
    setViewMonth(startOfMonth(initial));
    setAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom, width: rect.width });
    setPosition(null);
    setOpen(true);
  };

  const toggle = () => {
    if (open) closePopover(true);
    else openPopover();
  };

  const choose = (next: IsoDate | null) => {
    if (next !== value) onChange(next);
    closePopover(true);
  };

  const jumpTo = (next: IsoDate) => {
    setFocusDate(next);
    setViewMonth(startOfMonth(next));
  };

  const stepMonth = (delta: number) => {
    jumpTo(moveCalendarDate(focusDate, delta > 0 ? "PageDown" : "PageUp"));
  };

  // 外部点击、Esc、焦点移出、滚动和窗口变化时收起。
  // Esc 用捕获阶段拦下并停止传播，只关日期弹层，不连带关掉详情抽屉。
  useEffect(() => {
    if (!open) return;

    const isInside = (target: EventTarget | null) => {
      const node = target as Node | null;
      return (
        !!node && (triggerRef.current?.contains(node) || popoverRef.current?.contains(node))
      );
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!isInside(event.target)) closePopover(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closePopover(true);
    };
    const onFocusIn = (event: FocusEvent) => {
      if (!isInside(event.target)) closePopover(false);
    };
    const onScroll = (event: Event) => {
      if (popoverRef.current?.contains(event.target as Node)) return;
      closePopover(false);
    };
    const onResize = () => closePopover(false);
    const onBlur = () => closePopover(false);

    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn, true);
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn, true);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", onBlur);
    };
    // closePopover 只调用稳定的 setState 和 ref，不需要进依赖。
  }, [open]);

  // 先测量真实高度再定位：下方不够就翻到触发框上方。
  useLayoutEffect(() => {
    if (!open || !anchor || !popoverRef.current) return;

    const rect = popoverRef.current.getBoundingClientRect();
    setPosition(
      placePopover({
        anchorLeft: anchor.left,
        anchorTop: anchor.top,
        anchorBottom: anchor.bottom,
        width: popoverWidth,
        height: rect.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      }),
    );
  }, [open, anchor, popoverWidth, viewMonth]);

  // 等定位完成（弹层可见）后再聚焦，否则 focus() 会落在隐藏元素上。
  const positioned = position !== null;
  useEffect(() => {
    if (!open || !positioned) return;
    const target = popoverRef.current?.querySelector<HTMLButtonElement>(
      `[data-date="${focusDate}"]`,
    );
    target?.focus({ preventScroll: true });
  }, [open, positioned, focusDate, viewMonth]);

  const onPopoverKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (!isCalendarMoveKey(event.key)) return;
    event.preventDefault();
    jumpTo(moveCalendarDate(focusDate, event.key));
  };

  const weeks = monthGrid(viewMonth);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}：${value ? formatFieldDate(value, today) : placeholder}`}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            openPopover();
          }
        }}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg border bg-surface px-3 py-2 text-left text-[13.5px] outline-none transition-colors focus-visible:border-ember/70",
          open ? "border-ember/55 ring-2 ring-ember/10" : "border-line hover:border-line-strong",
          value ? "text-ink" : "text-ink-faint",
        )}
      >
        <IconCalendar
          className={cn("size-4 shrink-0", open ? "text-ember" : "text-ink-faint")}
        />
        <span className="tnum min-w-0 flex-1 truncate">
          {value ? formatFieldDate(value, today) : placeholder}
        </span>
        <IconChevronDown
          className={cn(
            "size-4 shrink-0 text-ink-faint transition-transform duration-150",
            open && "rotate-180",
          )}
        />
      </button>

      {open && anchor
        ? createPortal(
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={`${label}：选择日期`}
              data-date-picker
              onKeyDown={onPopoverKeyDown}
              onContextMenu={(event) => event.preventDefault()}
              style={{
                left: position?.left ?? anchor.left,
                top: position?.top ?? anchor.bottom + 6,
                width: popoverWidth,
                visibility: position ? "visible" : "hidden",
              }}
              className="anim-fade fixed z-50 rounded-2xl border border-line bg-surface p-3 text-ink shadow-[0_22px_54px_-18px_rgba(0,0,0,0.38),0_2px_8px_rgba(0,0,0,0.05)]"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label="上个月"
                  onClick={() => stepMonth(-1)}
                  className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
                >
                  <IconChevronLeft className="size-4" />
                </button>
                <div
                  aria-live="polite"
                  className="text-[13.5px] font-semibold tracking-[-0.01em]"
                >
                  {formatMonthLabel(viewMonth)}
                </div>
                <button
                  type="button"
                  aria-label="下个月"
                  onClick={() => stepMonth(1)}
                  className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
                >
                  <IconChevronRight className="size-4" />
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-7 gap-x-0.5" aria-hidden>
                {WEEKDAYS.map((weekday) => (
                  <span
                    key={weekday}
                    className="pb-1.5 text-center text-[11px] font-medium text-ink-faint"
                  >
                    {weekday}
                  </span>
                ))}
              </div>

              <div
                role="grid"
                aria-label={formatMonthLabel(viewMonth)}
                className="grid grid-cols-7 gap-x-0.5 gap-y-1"
              >
                {weeks.map((week, weekIndex) => (
                  <div key={weekIndex} role="row" className="contents">
                    {week.map((cell) => {
                      const selected = cell.date === value;
                      const isToday = cell.date === today;
                      const tone = selected
                        ? "bg-ember font-semibold text-on-ember shadow-[0_2px_8px_-2px_rgba(0,0,0,0.28)]"
                        : isToday
                          ? "bg-ember-soft/80 font-semibold text-ember hover:bg-ember-soft"
                          : cell.inMonth
                            ? "text-ink hover:bg-ember-soft hover:text-ember focus-visible:bg-ember-soft focus-visible:text-ember"
                            : "text-ink-faint/60 hover:bg-ember-soft hover:text-ember focus-visible:bg-ember-soft focus-visible:text-ember";

                      return (
                        <button
                          key={cell.date}
                          type="button"
                          role="gridcell"
                          data-date={cell.date}
                          tabIndex={cell.date === focusDate ? 0 : -1}
                          aria-selected={selected}
                          aria-current={isToday ? "date" : undefined}
                          aria-label={`${formatLong(cell.date)}${isToday ? "（今天）" : ""}${selected ? "，已选中" : ""}`}
                          onClick={() => choose(cell.date)}
                          className={cn(
                            "relative grid h-9 place-items-center rounded-lg text-[13px] tnum transition-colors",
                            tone,
                          )}
                        >
                          {Number(cell.date.slice(8, 10))}
                          {isToday && !selected ? (
                            <span
                              aria-hidden
                              className="absolute bottom-[3px] left-1/2 size-[3px] -translate-x-1/2 rounded-full bg-ember"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                <div className="flex items-center gap-0.5">
                  <Preset onClick={() => choose(today)}>今天</Preset>
                  <Preset onClick={() => choose(addDays(today, 1))}>明天</Preset>
                  <Preset onClick={() => choose(addDays(today, 3))}>三天后</Preset>
                  <Preset onClick={() => choose(addDays(today, 7))}>下周</Preset>
                </div>
                {allowClear && value ? (
                  <button
                    type="button"
                    onClick={() => choose(null)}
                    className="rounded-lg px-2 py-1.5 text-[12px] text-ink-faint transition-colors hover:bg-danger/10 hover:text-danger"
                  >
                    清除
                  </button>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function Preset({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg bg-bg px-2.5 py-1.5 text-[12px] font-medium text-ink-soft transition-colors hover:bg-ember-soft hover:text-ember"
    >
      {children}
    </button>
  );
}
