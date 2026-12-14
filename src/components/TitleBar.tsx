import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { IconClose, IconMinus, IconRestore, IconSquare } from "@/components/icons";
import { cn } from "@/lib/cn";

const appWindow = getCurrentWindow();

/** 自绘窗口控制：默认的 Windows 标题栏和这套配色打架。 */
export function TitleBar() {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    let unlisten: (() => void) | undefined;

    void appWindow.isMaximized().then(setMaximized);
    void appWindow.onResized(() => {
      void appWindow.isMaximized().then(setMaximized);
    }).then((fn) => {
      unlisten = fn;
    });

    return () => unlisten?.();
  }, []);

  return (
    <div className="absolute right-0 top-0 z-40 flex h-11 items-stretch">
      <ControlButton label="最小化" onClick={() => void appWindow.minimize()}>
        <IconMinus className="size-3.5" />
      </ControlButton>
      <ControlButton
        label={maximized ? "还原" : "最大化"}
        onClick={() => void appWindow.toggleMaximize()}
      >
        {maximized ? <IconRestore className="size-3.5" /> : <IconSquare className="size-3.5" />}
      </ControlButton>
      <ControlButton
        label="关闭"
        danger
        onClick={() => void appWindow.close()}
        className="w-[46px]"
      >
        <IconClose className="size-3.5" />
      </ControlButton>
    </div>
  );
}

function ControlButton({
  children,
  label,
  onClick,
  danger = false,
  className,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid w-[42px] place-items-center text-ink-soft transition-colors",
        danger
          ? "hover:bg-[#c42b1c] hover:text-white"
          : "hover:bg-black/[0.055] hover:text-ink dark:hover:bg-white/[0.07]",
        className,
      )}
    >
      {children}
    </button>
  );
}
