import { IconMonitor, IconMoon, IconSun } from "@/components/icons";
import { useTheme, type ThemeMode } from "@/lib/theme";
import { cn } from "@/lib/cn";

const MODES: { mode: ThemeMode; label: string; Icon: typeof IconSun }[] = [
  { mode: "light", label: "浅色", Icon: IconSun },
  { mode: "dark", label: "深色", Icon: IconMoon },
  { mode: "system", label: "跟随系统", Icon: IconMonitor },
];

export function ThemeSwitch() {
  const mode = useTheme((state) => state.mode);
  const setMode = useTheme((state) => state.setMode);

  return (
    <div className="flex items-center gap-0.5 rounded-md border border-line/70 bg-bg/40 p-0.5">
      {MODES.map(({ mode: value, label, Icon }) => (
        <button
          key={value}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={mode === value}
          onClick={() => setMode(value)}
          className={cn(
            "grid size-6 place-items-center rounded-[5px] transition-colors",
            mode === value
              ? "bg-surface text-ember shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-ink-faint hover:text-ink-soft",
          )}
        >
          <Icon className="size-3.5" />
        </button>
      ))}
    </div>
  );
}
