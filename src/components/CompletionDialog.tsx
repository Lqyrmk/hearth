import { useEffect } from "react";
import { useToggleTodo } from "@/data/queries";
import { formatLong } from "@/domain/dates";
import type { IsoDate } from "@/domain/types";
import { useUi } from "@/stores/ui";

/**
 * 完成已过安排日/截止日的条目时的两选一弹窗。
 * 「逾期完成」计入今天；「正常完成」按安排日（其次截止日）补记热力图，
 * 两者实际完成时间 completedAt 都是现在，Done 列表排序不受影响。
 */
export function CompletionDialog() {
  const prompt = useUi((state) => state.completionPrompt);
  const dismiss = useUi((state) => state.dismissCompletion);
  const toast = useUi((state) => state.toast);
  const toggle = useToggleTodo();

  useEffect(() => {
    if (!prompt) return;

    // 捕获阶段拦住 Esc，避免同时关掉下面的详情抽屉。
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [prompt, dismiss]);

  if (!prompt) return null;

  const { todoId, title, today, backfillDate } = prompt;

  const finish = (completedOn: IsoDate) => {
    const ui = useUi.getState();
    const fromDrawer = ui.detailId === todoId;

    dismiss();
    toggle.mutate(
      { id: todoId, done: true, completedOn },
      {
        onSuccess: () => {
          toast(`已完成「${title}」`, {
            label: "撤销",
            run: () => toggle.mutate({ id: todoId, done: false }),
          });
          const current = useUi.getState();
          if (fromDrawer && current.detailId === todoId) current.openDetail(null);
        },
      },
    );
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="取消完成"
        onClick={dismiss}
        className="anim-fade absolute inset-0 cursor-default bg-ink/25"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="completion-title"
        aria-describedby="completion-desc"
        className="anim-rise relative w-full max-w-[400px] rounded-2xl border border-line bg-surface p-5 shadow-[0_30px_80px_-28px_rgba(0,0,0,0.55)]"
      >
        <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-faint">
          完成日期
        </span>
        <h2
          id="completion-title"
          className="mt-1.5 text-[18px] font-medium leading-tight tracking-[-0.015em] text-ink"
        >
          {prompt.overdue ? "这条已经逾期" : "这条安排在过去"}
        </h2>
        <p id="completion-desc" className="mt-2 text-[12.5px] leading-[1.65] text-ink-soft">
          你是今天才做完，还是之前就做完了、只是忘了勾选？
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <button
            autoFocus
            type="button"
            onClick={() => finish(today)}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-bg/40 px-3.5 py-3 text-left transition-colors hover:border-ember/45 hover:bg-ember-soft"
          >
            <span className="min-w-0">
              <span className="block text-[13.5px] font-medium text-ink">逾期完成</span>
              <span className="mt-0.5 block text-[11.5px] text-ink-soft">
                今天才做完
              </span>
            </span>
            <span className="tnum shrink-0 rounded-md bg-surface px-2 py-1 text-[11px] text-ink-soft">
              {formatLong(today)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => finish(backfillDate)}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-ember/30 bg-ember-soft px-3.5 py-3 text-left transition-colors hover:border-ember/70"
          >
            <span className="min-w-0">
              <span className="block text-[13.5px] font-medium text-ink">正常完成</span>
              <span className="mt-0.5 block text-[11.5px] text-ink-soft">
                之前已经做完，只是忘了勾选
              </span>
            </span>
            <span className="tnum shrink-0 rounded-md bg-surface/75 px-2 py-1 text-[11px] font-medium text-ember">
              {formatLong(backfillDate)}
            </span>
          </button>
        </div>

        <p className="mt-3 text-[11px] leading-[1.55] text-ink-faint">
          会按所选日期记入热力图和「已完成」列表。按 Esc 取消。
        </p>
      </div>
    </div>
  );
}
