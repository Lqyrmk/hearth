import { useUi } from "@/stores/ui";

export function Toasts() {
  const toasts = useUi((state) => state.toasts);
  const dismiss = useUi((state) => state.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="anim-toast pointer-events-auto flex items-center gap-3 rounded-lg border border-line bg-surface py-2 pl-3.5 pr-2 text-[12.5px] text-ink shadow-[0_18px_40px_-16px_rgba(0,0,0,0.4)]"
        >
          <span>{toast.message}</span>
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.run();
                dismiss(toast.id);
              }}
              className="rounded-md px-2 py-1 text-[12px] font-medium text-ember transition-colors hover:bg-ember-soft"
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
