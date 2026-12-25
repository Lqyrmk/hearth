import { emit } from "@tauri-apps/api/event";
import { create } from "zustand";
import { DEFAULT_THEME, isThemeId, type ThemeId } from "@/lib/themes";

export type ThemeMode = "system" | "light" | "dark";

export const THEME_MODE_KEY = "hearth.theme";
export const THEME_PRESET_KEY = "hearth.preset";
export const THEME_CHANGED_EVENT = "hearth:theme";

export interface ThemeSnapshot {
  mode: ThemeMode;
  preset: ThemeId;
}

const media = window.matchMedia("(prefers-color-scheme: dark)");

function prefersDark(): boolean {
  return media.matches;
}

export function resolveDark(mode: ThemeMode): boolean {
  if (mode === "light") return false;
  if (mode === "dark") return true;
  return prefersDark();
}

/** 把明暗和配色一起写到根元素；首帧由 index.html / capture.html 的内联脚本做同样的事。 */
export function applyTheme(
  mode: ThemeMode,
  preset: ThemeId,
  root: HTMLElement = document.documentElement,
): void {
  root.classList.toggle("dark", resolveDark(mode));
  root.dataset.theme = preset;
}

function readMode(): ThemeMode {
  const saved = localStorage.getItem(THEME_MODE_KEY);
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
}

function readPreset(): ThemeId {
  const saved = localStorage.getItem(THEME_PRESET_KEY);
  return isThemeId(saved) ? saved : DEFAULT_THEME.id;
}

/** 捕获窗口是另一个 WebView，靠这个事件实时跟随主题切换（它不读 main 的 store）。 */
function broadcast(snapshot: ThemeSnapshot): void {
  void emit(THEME_CHANGED_EVENT, snapshot).catch(() => {
    /* 非 Tauri 环境（单测 / 浏览器预览）忽略 */
  });
}

interface ThemeState {
  mode: ThemeMode;
  preset: ThemeId;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  setPreset: (preset: ThemeId) => void;
  syncSystem: () => void;
}

const initialMode = readMode();
const initialPreset = readPreset();
applyTheme(initialMode, initialPreset);

export const useTheme = create<ThemeState>((set) => ({
  mode: initialMode,
  preset: initialPreset,
  isDark: resolveDark(initialMode),

  setMode: (mode) => {
    const preset = useTheme.getState().preset;
    localStorage.setItem(THEME_MODE_KEY, mode);
    applyTheme(mode, preset);
    set({ mode, isDark: resolveDark(mode) });
    broadcast({ mode, preset });
  },

  setPreset: (preset) => {
    const mode = useTheme.getState().mode;
    localStorage.setItem(THEME_PRESET_KEY, preset);
    applyTheme(mode, preset);
    set({ preset });
    broadcast({ mode, preset });
  },

  /** 系统主题变化时，仅在跟随系统模式下生效。 */
  syncSystem: () => {
    const { mode, preset } = useTheme.getState();
    if (mode !== "system") return;
    applyTheme(mode, preset);
    set({ isDark: prefersDark() });
    // 捕获窗口没有 watchSystemTheme，同样靠事件同步系统明暗变化。
    broadcast({ mode, preset });
  },
}));

export function watchSystemTheme(): () => void {
  const handler = () => useTheme.getState().syncSystem();
  media.addEventListener("change", handler);
  return () => media.removeEventListener("change", handler);
}
