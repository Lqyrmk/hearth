import "@fontsource-variable/inter";
import "@/styles/index.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/App";
import { TodoActionsProvider } from "@/hooks/useTodoActions";

/**
 * 数据都在本地，没有"网络抖动"这回事。
 * 所以不做自动重取，只靠 mutation 后的 invalidate 驱动刷新。
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Number.POSITIVE_INFINITY,
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

const container = document.getElementById("root");
if (!container) throw new Error("missing #root");

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TodoActionsProvider>
        <App />
      </TodoActionsProvider>
    </QueryClientProvider>
  </StrictMode>,
);
