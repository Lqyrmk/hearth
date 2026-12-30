import { useEffect, useRef, useState, type FormEvent } from "react";
import { IconCheck, IconClose, IconDice, IconTrash } from "@/components/icons";
import {
  useCreateList,
  useDeleteList,
  useLists,
  useListUsage,
  useUpdateList,
} from "@/data/queries";
import {
  PROJECT_COLORS,
  PROJECT_COLOR_NAMES,
  isProjectColor,
  pickProjectColor,
} from "@/domain/projectColor";
import type { ProjectColor, TodoList } from "@/domain/types";
import { cn } from "@/lib/cn";
import { projectSwatchClass } from "@/lib/projectTag";
import { useUi } from "@/stores/ui";

type Step = "form" | "delete";

/**
 * 新建 / 编辑项目共用一个弹窗；编辑态底部的「删除项目」切到确认步。
 * 删除只移除项目并把待办改为无项目，不删除任何待办。
 */
export function ProjectDialog() {
  const editor = useUi((state) => state.projectEditor);
  const close = useUi((state) => state.closeProjectEditor);
  const { data: lists } = useLists();

  const listId = editor?.listId ?? null;
  const list = listId ? (lists?.find((item) => item.id === listId) ?? null) : null;
  const missing = Boolean(listId) && lists !== undefined && list === null;

  useEffect(() => {
    // 弹窗开着时项目被别处删掉了：收起弹窗，别让全局快捷键一直被挡住。
    if (missing) close();
  }, [missing, close]);

  if (!editor) return null;
  if (listId && !list) return null;

  return (
    <ProjectDialogBody
      key={listId ?? "new"}
      list={list}
      existingColors={(lists ?? []).map((item) => item.color)}
    />
  );
}

function ProjectDialogBody({
  list,
  existingColors,
}: {
  list: TodoList | null;
  existingColors: ProjectColor[];
}) {
  const close = useUi((state) => state.closeProjectEditor);
  const toast = useUi((state) => state.toast);
  const createList = useCreateList();
  const updateList = useUpdateList();
  const deleteList = useDeleteList();
  const { data: usage, isPending: usageLoading, isError: usageError } = useListUsage();

  const editing = list !== null;
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState(list?.name ?? "");
  const [color, setColor] = useState<ProjectColor | "random">(list?.color ?? "random");
  /** mutate 的 isPending 要等下一次渲染才反映到按钮上，这里先拦住同一拍里的二次提交。 */
  const inFlight = useRef(false);

  const busy = createList.isPending || updateList.isPending || deleteList.isPending;
  const colorHint =
    color === "random" ? "不选就随机" : `已选 · ${PROJECT_COLOR_NAMES[color]}`;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (!inFlight.current) close();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [close]);

  const requestClose = () => {
    if (!inFlight.current) close();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;

    const value = name.trim();
    if (!value) return;

    if (list) {
      if (!isProjectColor(color)) return;
      if (value === list.name && color === list.color) {
        close();
        return;
      }

      inFlight.current = true;
      updateList.mutate(
        { id: list.id, patch: { name: value, color } },
        {
          onSuccess: () => {
            toast(`已保存项目「${value}」`, { tone: "success" });
            close();
          },
          onError: () => {
            inFlight.current = false;
            toast(`没能保存项目「${value}」，请再试一次`, { tone: "error" });
          },
        },
      );
      return;
    }

    const chosen = color === "random" ? pickProjectColor(existingColors) : color;
    inFlight.current = true;
    createList.mutate(
      { name: value, color: chosen },
      {
        onSuccess: () => {
          toast(`已创建项目「${value}」`, { tone: "success" });
          close();
        },
        onError: () => {
          inFlight.current = false;
          toast(`没能创建项目「${value}」，请再试一次`, { tone: "error" });
        },
      },
    );
  };

  const counts = list ? usage?.[list.id] : undefined;
  const hasCounts = usage !== undefined;
  const totalTodos = counts ? counts.open + counts.done : hasCounts ? 0 : null;
  /** 用量没查到也不拦着删项目：退回不带数字的文案。 */
  const canConfirmDelete = hasCounts || (!usageLoading && usageError);
  const deleteCopy = !hasCounts
    ? "项目里的待办都会保留。"
    : totalTodos === 0
      ? "这个项目里没有待办。"
      : `项目里的 ${totalTodos} 条待办都会保留。`;

  const confirmDelete = () => {
    if (!list || inFlight.current || !canConfirmDelete) return;

    inFlight.current = true;
    deleteList.mutate(list.id, {
      onSuccess: () => {
        const ui = useUi.getState();
        if (ui.listFilter === list.id) ui.setListFilter(null);

        toast(
          hasCounts && totalTodos !== null && totalTodos > 0
            ? `已删除项目「${list.name}」，${totalTodos} 条待办已保留`
            : `已删除项目「${list.name}」`,
          { tone: "info" },
        );
        close();
      },
      onError: () => {
        inFlight.current = false;
        toast(`没能删除项目「${list.name}」，请再试一次`, { tone: "error" });
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="关闭项目弹窗"
        onClick={requestClose}
        className="anim-fade absolute inset-0 cursor-default bg-ink/25"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        data-project-dialog={step}
        className="anim-rise relative w-full max-w-[400px] rounded-2xl border border-line bg-surface p-5 shadow-[0_30px_80px_-28px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="pt-1.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-faint">
            {step === "delete" ? "删除项目" : "项目"}
          </span>
          <button
            type="button"
            aria-label="关闭"
            disabled={busy}
            onClick={requestClose}
            className="-mr-1.5 -mt-1.5 grid size-8 shrink-0 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-bg hover:text-ink disabled:opacity-50"
          >
            <IconClose className="size-3.5" />
          </button>
        </div>

        {step === "delete" && list ? (
          <>
            <h2
              id="project-dialog-title"
              className="mt-1 text-[18px] font-medium leading-tight tracking-[-0.015em] text-ink"
            >
              删除项目「{list.name}」？
            </h2>
            <p className="mt-2 text-[12.5px] leading-[1.65] text-ink-soft">{deleteCopy}</p>

            <div className="mt-5 flex items-center justify-end gap-1">
              <button
                autoFocus
                type="button"
                disabled={busy}
                onClick={() => setStep("form")}
                className="rounded-md px-3 py-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-bg hover:text-ink disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                disabled={busy || !canConfirmDelete}
                onClick={confirmDelete}
                className="rounded-lg bg-danger/10 px-4 py-2 text-[13.5px] font-medium text-danger transition-colors hover:bg-danger/15 disabled:cursor-default disabled:opacity-50"
              >
                删除项目
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <h2
              id="project-dialog-title"
              className="mt-1 text-[18px] font-medium leading-tight tracking-[-0.015em] text-ink"
            >
              {editing ? "编辑项目" : "新建项目"}
            </h2>

            <div className="mt-4 flex flex-col gap-3.5">
              <label className="flex flex-col">
                <span className="mb-1.5 block text-[12px] font-medium text-ink-faint">名称</span>
                <input
                  autoFocus
                  value={name}
                  disabled={busy}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="项目名称"
                  aria-label="项目名称"
                  spellCheck={false}
                  className="h-[42px] w-full rounded-lg border border-line bg-surface px-3.5 text-[13.5px] text-ink outline-none transition-colors placeholder:text-ink-faint hover:border-line-strong focus:border-ember/70 focus:ring-2 focus:ring-ember/15 disabled:opacity-60"
                />
              </label>

              <div className="flex flex-col">
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <span
                    id="project-color-label"
                    className="text-[12px] font-medium text-ink-faint"
                  >
                    书签颜色
                  </span>
                  <span className="text-[11px] text-ink-faint">{colorHint}</span>
                </div>

                <div
                  role="group"
                  aria-labelledby="project-color-label"
                  className="flex flex-wrap items-center gap-2.5 py-0.5"
                >
                  {editing ? null : (
                    <button
                      type="button"
                      aria-pressed={color === "random"}
                      disabled={busy}
                      onClick={() => setColor("random")}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-60",
                        color === "random"
                          ? "border-ember/45 bg-ember-soft text-ink"
                          : "border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink",
                      )}
                    >
                      <IconDice
                        className={cn("size-3", color === "random" && "text-ember")}
                        aria-hidden="true"
                      />
                      随机
                    </button>
                  )}

                  {PROJECT_COLORS.map((option) => {
                    const selected = color === option;
                    const label = PROJECT_COLOR_NAMES[option];
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-label={label}
                        aria-pressed={selected}
                        title={label}
                        data-project-color={option}
                        disabled={busy}
                        onClick={() => setColor(option)}
                        className={cn(
                          "grid size-[26px] shrink-0 place-items-center rounded-full border border-ink/10 transition-shadow disabled:opacity-60",
                          projectSwatchClass(option),
                          selected && "ring-2 ring-ink/40 ring-offset-2 ring-offset-surface",
                        )}
                      >
                        {selected ? (
                          <IconCheck
                            className="size-3 text-on-tag"
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              {editing && list ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setStep("delete")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                >
                  <IconTrash className="size-4" aria-hidden="true" />
                  删除项目
                </button>
              ) : (
                <span aria-hidden="true" />
              )}

              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={requestClose}
                  className="rounded-md px-3 py-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-bg hover:text-ink disabled:opacity-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={busy || !name.trim()}
                  className="rounded-lg bg-ember px-4 py-2 text-[13.5px] font-medium text-on-ember transition-colors hover:brightness-105 disabled:cursor-default disabled:opacity-50"
                >
                  {editing ? "保存" : "创建"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
