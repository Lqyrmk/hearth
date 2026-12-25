import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  IconCheck,
  IconChevronDown,
  IconClose,
  IconMonitor,
  IconMoon,
  IconPalette,
  IconSun,
} from "@/components/icons";
import { placePopover, type PopoverPosition } from "@/domain/popover";
import { cn } from "@/lib/cn";
import { useTheme, type ThemeMode } from "@/lib/theme";
import { THEME_PRESETS, getThemePreset } from "@/lib/themes";

const MODES: { mode: ThemeMode; label: string; Icon: typeof IconSun }[] = [
  { mode: "light", label: "浅色", Icon: IconSun },
  { mode: "dark", label: "深色", Icon: IconMoon },
  { mode: "system", label: "跟随系统", Icon: IconMonitor },
];

/** 卡片底部的 5 个代表色点：底色 / 侧栏 / 主色 / 文字 / 热力中段。 */
const SWATCHES: { className: string; title: string }[] = [
  { className: "bg-bg", title: "底色" },
  { className: "bg-panel", title: "侧栏" },
  { className: "bg-ember", title: "主色" },
  { className: "bg-ink", title: "文字" },
  { className: "bg-[var(--heat-3)]", title: "热力" },
];

const PANEL_WIDTH = 392;

interface AnchorRect {
  left: number;
  top: number;
  bottom: number;
  width: number;
}

/**
 * 侧栏左下角的主题入口：一个按钮 + 向上展开的配色方案面板。
 * 面板内的预览卡片通过嵌套的 data-theme 复用 index.css 里的主题 token，
 * 所以预览颜色永远和切换后的真实界面一致，深色模式下也会自动展示深色色板。
 */
export function ThemePicker() {
  const mode = useTheme((state) => state.mode);
  const preset = useTheme((state) => state.preset);
  const setMode = useTheme((state) => state.setMode);
  const setPreset = useTheme((state) => state.setPreset);
  const current = getThemePreset(preset);

  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const panelWidth = Math.min(PANEL_WIDTH, Math.max(300, window.innerWidth - 16));

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    setAnchor(null);
    setPosition(null);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  };

  const openPicker = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom, width: rect.width });
    setPosition(null);
    setOpen(true);
  };

  const toggle = () => {
    if (open) close(true);
    else openPicker();
  };

  useEffect(() => {
    if (!open) return;

    const isInside = (target: EventTarget | null) => {
      const node = target as Node | null;
      return (
        !!node && (triggerRef.current?.contains(node) || panelRef.current?.contains(node))
      );
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!isInside(event.target)) close(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close(true);
    };
    const onFocusIn = (event: FocusEvent) => {
      if (!isInside(event.target)) close(false);
    };
    const onScroll = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      close(false);
    };
    const onResize = () => close(false);
    const onBlur = () => close(false);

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
    // close 只调用稳定的 setState 和 ref，不需要进依赖。
  }, [open]);

  // 先量面板真实高度再定位：侧栏底部放不下时自动翻到按钮上方。
  useLayoutEffect(() => {
    if (!open || !anchor || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    setPosition(
      placePopover({
        anchorLeft: anchor.left,
        anchorTop: anchor.top,
        anchorBottom: anchor.bottom,
        width: panelWidth,
        height: rect.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        gap: 8,
      }),
    );
  }, [open, anchor, panelWidth]);

  // 打开后把焦点放到当前选中的方案上；之后点击别的卡片不抢焦点。
  const positioned = position !== null;
  useLayoutEffect(() => {
    if (!open || !positioned) return;
    const target = panelRef.current?.querySelector<HTMLButtonElement>(
      `[data-theme-card="${preset}"]`,
    );
    target?.focus({ preventScroll: true });
    // 只在刚打开并定位完成时聚焦一次；切换方案时不重新聚焦。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, positioned]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`主题：${current.name}（${current.english}）`}
        title="切换主题"
        onClick={toggle}
        className={cn(
          "flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[12px] transition-colors",
          open
            ? "border-ember/50 bg-surface text-ink"
            : "border-line/70 bg-surface/60 text-ink-soft hover:border-line-strong hover:bg-surface hover:text-ink",
        )}
      >
        <IconPalette
          className={cn("size-3.5 shrink-0", open ? "text-ember" : "text-ink-faint")}
        />
        <span className="font-medium leading-none">{current.name}</span>
        <IconChevronDown
          className={cn(
            "size-3 shrink-0 text-ink-faint transition-transform duration-150",
            open && "rotate-180",
          )}
        />
      </button>

      {open && anchor
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="主题"
              data-theme-picker
              style={{
                left: position?.left ?? anchor.left,
                top: position?.top ?? anchor.bottom + 8,
                width: panelWidth,
              }}
              className={cn(
                "fixed z-50 max-h-[calc(100vh-24px)] overflow-y-auto rounded-2xl border border-line bg-bg p-3 text-ink shadow-[0_22px_54px_-18px_rgba(0,0,0,0.38),0_2px_8px_rgba(0,0,0,0.05)]",
                // 定位前先透明并禁用点击，避免闪一下；不用 visibility: hidden，
                // 否则聚焦会在方案卡片上失效。
                position ? "anim-fade" : "pointer-events-none opacity-0",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold tracking-[-0.01em]">主题</span>
                <button
                  type="button"
                  aria-label="关闭主题面板"
                  onClick={() => close(true)}
                  className="grid size-7 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-panel hover:text-ink"
                >
                  <IconClose className="size-3.5" />
                </button>
              </div>

              <div
                role="group"
                aria-label="外观模式"
                className="mt-2 grid grid-cols-3 gap-0.5 rounded-lg bg-panel p-0.5"
              >
                {MODES.map(({ mode: value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={mode === value}
                    onClick={() => setMode(value)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-md px-1.5 py-1.5 text-[11.5px] transition-colors",
                      mode === value
                        ? "bg-surface font-medium text-ember shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                        : "text-ink-soft hover:text-ink",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex items-baseline justify-between px-0.5">
                <span className="text-[11px] font-medium text-ink-soft">配色方案</span>
                <span className="text-[10px] text-ink-faint">每套都有浅色 / 深色</span>
              </div>

              <div role="group" aria-label="配色方案" className="mt-1.5 grid grid-cols-2 gap-2">
                {THEME_PRESETS.map((theme) => {
                  const selected = theme.id === preset;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      data-theme-card={theme.id}
                      aria-pressed={selected}
                      aria-label={`${theme.name} ${theme.english}：${theme.hint}`}
                      title={theme.hint}
                      onClick={() => setPreset(theme.id)}
                      className={cn(
                        "group relative flex flex-col gap-1.5 rounded-xl border p-1.5 text-left transition-all",
                        selected
                          ? "border-ember/65 bg-surface ring-2 ring-ember/15"
                          : "border-line bg-surface/60 hover:border-line-strong hover:bg-surface",
                      )}
                    >
                      <div
                        data-theme={theme.id}
                        className="h-[70px] overflow-hidden rounded-lg border border-black/5 bg-bg"
                      >
                        <ThemeThumb />
                      </div>

                      {selected ? (
                        <span className="absolute right-2.5 top-2.5 grid size-4 place-items-center rounded-full bg-ember text-on-ember ring-2 ring-surface">
                          <IconCheck className="size-2.5" />
                        </span>
                      ) : null}

                      <div className="flex items-baseline gap-1.5 px-0.5">
                        <span className="text-[12.5px] font-medium text-ink">{theme.name}</span>
                        <span className="ml-auto text-[9.5px] uppercase tracking-[0.05em] text-ink-faint">
                          {theme.english}
                        </span>
                      </div>

                      <div
                        data-theme={theme.id}
                        className="flex items-center gap-1.5 px-0.5 pb-0.5"
                      >
                        {SWATCHES.map((dot) => (
                          <span
                            key={dot.title}
                            title={dot.title}
                            aria-hidden
                            className={cn(
                              "size-2.5 rounded-full ring-1 ring-inset ring-ink/15",
                              dot.className,
                            )}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/** 迷你应用缩略图：全部用主题 token 类名，颜色由外层 data-theme 决定。 */
function ThemeThumb() {
  return (
    <div className="flex h-full bg-bg">
      <div className="flex w-[31%] flex-col gap-1 border-r border-line bg-panel p-1.5">
        <div className="mb-0.5 flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-ember" />
          <span className="h-1 w-3 rounded-full bg-ink/50" />
        </div>
        <span className="h-2 w-full rounded-[3px] border border-line bg-surface" />
        <span className="h-1 w-4/5 rounded-full bg-line-strong/60" />
        <span className="h-1 w-1/2 rounded-full bg-line-strong/60" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 px-2 py-2">
        <span className="mb-0.5 h-1.5 w-1/2 rounded-full bg-ink/75" />
        <div className="flex items-center gap-1">
          <span className="size-1.5 shrink-0 rounded-full border border-line-strong bg-surface" />
          <span className="h-1 flex-1 rounded-full bg-ink/35" />
          <span className="h-1.5 w-4 shrink-0 rounded-sm bg-ember-soft" />
        </div>
        <div className="flex items-center gap-1">
          <span className="size-1.5 shrink-0 rounded-full border border-line-strong bg-surface" />
          <span className="h-1 w-3/5 rounded-full bg-ink/35" />
          <span className="h-1.5 w-4 shrink-0 rounded-sm bg-line/70" />
        </div>
        <div className="mt-auto flex gap-1">
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className="size-2 rounded-[2px]"
              style={{ background: `var(--heat-${level})` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
