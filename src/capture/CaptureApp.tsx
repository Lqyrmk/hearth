import { emit } from "@tauri-apps/api/event";
import { getCurrentWindow, LogicalSize, Window } from "@tauri-apps/api/window";
import { useEffect, useRef, useState } from "react";
import { DuplicatePrompt } from "@/components/DuplicatePrompt";
import { IconFlame } from "@/components/icons";
import { useCreateTodo, useDuplicateCheck } from "@/data/queries";
import { todayIso } from "@/domain/dates";
import type { Todo, TodoList } from "@/domain/types";

const appWindow = getCurrentWindow();

// 与 src-tauri/tauri.conf.json 里 capture 窗口的尺寸保持一致。
const CAPTURE_WIDTH = 620;
const CAPTURE_HEIGHT = 104;
// 出现同名提示时向下展开：输入框 88 + 间距 8 + 提示卡 ~62 + 上下留白 16。
const CAPTURE_PROMPT_HEIGHT = 188;

interface PendingDuplicate {
  title: string;
  matches: Todo[];
  lists: TodoList[];
}

/**
 * 全局捕获窗口：一个输入框，回车即存，Esc 或失焦即退。
 * 目标是把"想起来一件事"到"记下来"压到 3 秒以内。
 * 遇到同名未完成条目时原地展开一条确认提示，不直接写入也不直接关窗。
 */
export function CaptureApp() {
  const [title, setTitle] = useState("");
  const [duplicate, setDuplicate] = useState<PendingDuplicate | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasPromptRef = useRef(false);
  /** 输入变化或新一轮提交都会让旧的异步查重结果作废 */
  const sequenceRef = useRef(0);

  const checkDuplicates = useDuplicateCheck();
  const create = useCreateTodo();

  const busy = duplicate !== null || checking || create.isPending;

  useEffect(() => {
    hasPromptRef.current = duplicate !== null;
  }, [duplicate]);

  // 提示开着时通知 Rust 壳：失焦不要隐藏窗口，等用户做完选择。
  useEffect(() => {
    void emit("hearth:capture-busy", busy);
  }, [busy]);

  // 提示出现时把窗口向下展开，收起时恢复原来的矮条，避免内容被裁掉。
  useEffect(() => {
    let cancelled = false;
    const height = duplicate ? CAPTURE_PROMPT_HEIGHT : CAPTURE_HEIGHT;
    void appWindow
      .setSize(new LogicalSize(CAPTURE_WIDTH, height))
      .then(() => (cancelled ? undefined : appWindow.center()))
      .catch(() => {
        /* 窗口正在关闭等场景，忽略 */
      });
    return () => {
      cancelled = true;
    };
  }, [duplicate]);

  useEffect(() => {
    inputRef.current?.focus();

    const pending = appWindow.onFocusChanged(({ payload: focused }) => {
      if (!focused) return;
      // 提示同名时用户可能只是切出去又回来，不能把正在确认的内容清掉。
      if (hasPromptRef.current) return;
      setTitle("");
      setError(null);
      inputRef.current?.focus();
    });

    return () => {
      void pending.then((unlisten) => unlisten());
    };
  }, []);

  const hideCapture = () => {
    sequenceRef.current += 1;
    setTitle("");
    setDuplicate(null);
    setChecking(false);
    setError(null);
    void emit("hearth:capture-busy", false);
    void appWindow.setSize(new LogicalSize(CAPTURE_WIDTH, CAPTURE_HEIGHT)).catch(() => undefined);
    void appWindow.hide();
  };

  const createTodo = (value: string) => {
    create.mutate(
      { title: value },
      {
        onSuccess: () => {
          void emit("hearth:changed");
          hideCapture();
        },
        onError: () => {
          setError("保存失败，请重试");
        },
      },
    );
  };

  const submit = async () => {
    const value = title.trim();
    if (!value || checking || create.isPending) return;
    if (duplicate) {
      viewExisting();
      return;
    }

    setError(null);
    const sequence = ++sequenceRef.current;
    setChecking(true);
    try {
      const { matches, lists } = await checkDuplicates(value);
      if (sequence !== sequenceRef.current) return;

      if (matches.length > 0) {
        setDuplicate({ title: value, matches, lists });
        return;
      }
      createTodo(value);
    } catch {
      if (sequence === sequenceRef.current) {
        setError("检查失败，请重试");
      }
    } finally {
      if (sequence === sequenceRef.current) setChecking(false);
    }
  };

  const viewExisting = () => {
    const target = duplicate?.matches[0];
    if (!target) return;

    sequenceRef.current += 1;
    void emit("hearth:reveal-todo", target.id);
    void emit("hearth:capture-busy", false);
    setTitle("");
    setDuplicate(null);
    setChecking(false);
    setError(null);
    void appWindow.setSize(new LogicalSize(CAPTURE_WIDTH, CAPTURE_HEIGHT)).catch(() => undefined);
    void appWindow.hide();

    // 把主窗口带到前台、必要时从最小化恢复，再打开那条待办。
    void Window.getByLabel("main")
      .then(async (main) => {
        if (!main) return;
        if (await main.isMinimized()) await main.unminimize();
        await main.show();
        await main.setFocus();
      })
      .catch(() => undefined);
  };

  const createAnyway = () => {
    if (!duplicate || create.isPending) return;
    setError(null);
    createTodo(duplicate.title);
  };

  const dismissDuplicate = () => {
    if (create.isPending) return;
    sequenceRef.current += 1;
    setDuplicate(null);
    setChecking(false);
    setError(null);
    requestAnimationFrame(() => {
      const input = inputRef.current;
      input?.focus();
      input?.setSelectionRange(input.value.length, input.value.length);
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    if (duplicate) dismissDuplicate();
    else hideCapture();
  };

  const today = todayIso();

  return (
    <div onKeyDown={handleKeyDown} className="flex h-full w-full flex-col gap-2 p-2">
      <div className="flex h-[88px] w-full shrink-0 items-center gap-3 rounded-xl border border-line bg-surface px-4 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.4)]">
        <IconFlame className="size-[15px] shrink-0 text-ember" />
        <input
          ref={inputRef}
          value={title}
          disabled={create.isPending}
          onChange={(event) => {
            sequenceRef.current += 1;
            setTitle(event.target.value);
            setDuplicate(null);
            setChecking(false);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              event.preventDefault();
              void submit();
            }
          }}
          placeholder="要做什么？"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-faint disabled:opacity-60"
        />
        {error ? <span className="shrink-0 text-[11px] text-danger">{error}</span> : null}
        <kbd className="shrink-0 rounded border border-line px-1.5 py-px text-[10px] text-ink-faint">
          {checking || create.isPending ? "…" : "⏎"}
        </kbd>
      </div>

      {duplicate ? (
        <DuplicatePrompt
          compact
          matches={duplicate.matches}
          lists={duplicate.lists}
          today={today}
          creating={create.isPending}
          onView={viewExisting}
          onCreateAnyway={createAnyway}
        />
      ) : null}
    </div>
  );
}
