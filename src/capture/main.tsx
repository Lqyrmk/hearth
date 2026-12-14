import "@fontsource-variable/inter";
import "@/styles/index.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CaptureApp } from "./CaptureApp";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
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
