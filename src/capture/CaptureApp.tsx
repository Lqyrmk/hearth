import { emit } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useRef, useState } from "react";
import { IconFlame } from "@/components/icons";
import { useCreateTodo } from "@/data/queries";

const appWindow = getCurrentWindow();

/**
 * 全局捕获窗口：一个输入框，回车即存，Esc 或失焦即退。
 * 目标是把"想起来一件事"到"记下来"压到 3 秒以内。
 */
export function CaptureApp() {
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const create = useCreateTodo();

  useEffect(() => {
    inputRef.current?.focus();

    const pending = appWindow.onFocusChanged(({ payload: focused }) => {
      if (!focused) return;
      setTitle("");
      inputRef.current?.focus();
    });

    return () => {
      void pending.then((unlisten) => unlisten());
    };
  }, []);

  const submit = () => {
    const value = title.trim();
    if (!value || create.isPending) return;

    create.mutate(
      { title: value },
      {
        onSuccess: () => {
          setTitle("");
          void emit("hearth:changed");
          void appWindow.hide();
        },
      },
    );
  };

  return (
    <div className="flex h-full w-full p-2">
      <div className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.4)]">
        <IconFlame className="size-[15px] shrink-0 text-ember" />
        <input
          ref={inputRef}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
            if (event.key === "Escape") void appWindow.hide();
          }}
          placeholder="要做什么？"
          spellCheck={false}
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-faint"
        />
        <kbd className="shrink-0 rounded border border-line px-1.5 py-px text-[10px] text-ink-faint">
          ⏎
        </kbd>
      </div>
    </div>
  );
}
