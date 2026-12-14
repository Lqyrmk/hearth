import { create } from "zustand";

export type ThemeMode = "system" | "light" | "dark";

const STORAGE_KEY = "hearth.theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");

function prefersDark(): boolean {
  return media.matches;
}

export function resolveDark(mode: ThemeMode): boolean {
  if (mode === "light") return false;
  if (mode === "dark") return true;
  return prefersDark();
}

export function applyTheme(mode: ThemeMode): void {
  document.documentElement.classList.toggle("dark", resolveDark(mode));
}

function readMode(): ThemeMode {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
}

interface ThemeState {
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  syncSystem: () => void;
}

const initial = readMode();

export const useTheme = create<ThemeState>((set) => ({
  mode: initial,
  isDark: resolveDark(initial),

  setMode: (mode) => {
    localStorage.setItem(STORAGE_KEY, mode);
    applyTheme(mode);
    set({ mode, isDark: resolveDark(mode) });
  },

  /** 系统主题变化时，仅在跟随系统模式下生效。 */
  syncSystem: () => {
    if (useTheme.getState().mode !== "system") return;
    applyTheme("system");
    set({ isDark: prefersDark() });
  },
}));

export function watchSystemTheme(): () => void {
  const handler = () => useTheme.getState().syncSystem();
  media.addEventListener("change", handler);
  return () => media.removeEventListener("change", handler);
}
