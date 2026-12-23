import { useEffect, useRef, useState } from "react";
import { IconAlert, IconCheck, IconInfo } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useUi, type Toast, type ToastTone } from "@/stores/ui";

const TONE_ICON: Record<ToastTone, typeof IconCheck> = {
  success: IconCheck,
  info: IconInfo,
  error: IconAlert,
};

const TONE_BADGE: Record<ToastTone, string> = {
  success: "bg-ember-soft text-ember",
  info: "bg-line/60 text-ink-soft",
  error: "bg-danger/10 text-danger",
};

/**
 * 底部操作反馈条：成功/普通/错误三档，可选一个「撤销」动作。
 * 悬停或键盘聚焦时暂停倒计时；同一 key 的旧提示由 store 替换。
 */
export function Toasts() {
  const toasts = useUi((state) => state.toasts);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4">
      <div
        aria-live="polite"
        aria-atomic="false"
        className="flex w-full max-w-[440px] flex-col items-center gap-2"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </div>
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useUi((state) => state.dismissToast);
  const [paused, setPaused] = useState(false);
  const [running, setRunning] = useState(false);
  const remainingRef = useRef(toast.durationMs);

  useEffect(() => {
    if (paused) return;

    const startedAt = Date.now();
    const timer = window.setTimeout(
      () => dismiss(toast.id),
      Math.max(0, remainingRef.current),
    );

    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAt));
    };
  }, [paused, dismiss, toast.id]);

  const Icon = TONE_ICON[toast.tone];

  const runAction = async () => {
    if (!toast.action || running) return;
    setRunning(true);
    try {
      await toast.action.run();
    } finally {
      setRunning(false);
      dismiss(toast.id);
    }
  };

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      data-toast={toast.tone}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      className="anim-toast pointer-events-auto flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface py-2 pl-2.5 pr-2 text-[12.5px] text-ink shadow-[0_20px_44px_-18px_rgba(0,0,0,0.45)]"
    >
      <span
        aria-hidden
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-lg",
          TONE_BADGE[toast.tone],
        )}
      >
        <Icon className="size-3.5" />
      </span>

      <span className="line-clamp-2 min-w-0 flex-1 break-words py-1 leading-[1.45]">
        {toast.message}
      </span>

      {toast.action ? (
        <button
          type="button"
          disabled={running}
          onClick={() => void runAction()}
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-ember transition-colors hover:bg-ember-soft disabled:opacity-50"
        >
          {toast.action.label}
        </button>
      ) : null}
    </div>
  );
}
