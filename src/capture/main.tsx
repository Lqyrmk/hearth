import "@fontsource-variable/inter";
import "@/styles/index.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { listen } from "@tauri-apps/api/event";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { applyTheme, THEME_CHANGED_EVENT, type ThemeMode } from "@/lib/theme";
import { isThemeId } from "@/lib/themes";
import { CaptureApp } from "./CaptureApp";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

// 捕获窗口和主窗口是两个 WebView：主窗口切主题时通过事件同步明暗和配色。
void listen<{ mode: ThemeMode; preset: unknown }>(THEME_CHANGED_EVENT, (event) => {
  const { mode, preset } = event.payload;
  if ((mode === "light" || mode === "dark" || mode === "system") && isThemeId(preset)) {
    applyTheme(mode, preset);
  }
}).catch(() => {
  /* 非 Tauri 环境忽略 */
});

const container = document.getElementById("root");
if (!container) throw new Error("missing #root");

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <CaptureApp />
    </QueryClientProvider>
  </StrictMode>,
);
