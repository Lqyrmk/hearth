import { useQueryClient } from "@tanstack/react-query";
import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { CompletionDialog } from "@/components/CompletionDialog";
import { DetailDrawer } from "@/components/DetailDrawer";
import { ProjectDialog } from "@/components/ProjectDialog";
import { QuickAdd } from "@/components/QuickAdd";
import { Sidebar } from "@/components/Sidebar";
import { TitleBar } from "@/components/TitleBar";
import { Toasts } from "@/components/Toasts";
import { TodoContextMenu } from "@/components/TodoContextMenu";
import { qk, useLists } from "@/data/queries";
import { repo } from "@/data/repo";
import { useGlobalKeys } from "@/hooks/useGlobalKeys";
import { todayIso } from "@/domain/dates";
import { watchSystemTheme } from "@/lib/theme";
import { useUi } from "@/stores/ui";
import { AllView } from "@/views/AllView";
import { DoneView } from "@/views/DoneView";
import { LaterView } from "@/views/LaterView";
import { StatsView } from "@/views/StatsView";
import { TodayView } from "@/views/TodayView";

export function App() {
  const view = useUi((state) => state.view);
  const listFilter = useUi((state) => state.listFilter);
  const setListFilter = useUi((state) => state.setListFilter);
  const { data: lists = [], isSuccess: listsLoaded } = useLists();
  /** 过滤的项目已经不在列表里时，不能拿旧 id 去建待办（外键会拒绝）。 */
  const quickAddListId =
    listFilter && lists.some((list) => list.id === listFilter) ? listFilter : null;
  const queryClient = useQueryClient();

  useGlobalKeys();

  // 项目在别处被删掉时，清掉悬空的过滤，避免「全部」显示着项目过滤的残影。
  useEffect(() => {
    if (!listsLoaded || listFilter === null) return;
    if (!lists.some((list) => list.id === listFilter)) setListFilter(null);
  }, [listsLoaded, lists, listFilter, setListFilter]);

  // 跟随系统明暗
  useEffect(() => watchSystemTheme(), []);

  // 捕获窗口写入后，主窗口需要刷新（两个窗口各有一个 QueryClient）
  useEffect(() => {
    const pending = listen("hearth:changed", () => {
      void queryClient.invalidateQueries({ queryKey: ["todos"] });
      void queryClient.invalidateQueries({ queryKey: ["heatmap"] });
    });

    return () => {
      void pending.then((unlisten) => unlisten());
    };
  }, [queryClient]);

  // 捕获窗口里点「查看已有的」：先取最新数据确认那条还在，再跳到「全部」并打开详情。
  useEffect(() => {
    let disposed = false;
    const pending = listen<string>("hearth:reveal-todo", async (event) => {
      const id = event.payload;
      try {
        const [open] = await Promise.all([
          queryClient.fetchQuery({
            queryKey: qk.open,
            queryFn: () => repo.openTodos(),
            staleTime: 0,
          }),
          queryClient.fetchQuery({
            queryKey: qk.lists,
            queryFn: () => repo.lists(),
            staleTime: 0,
          }),
        ]);
        if (disposed) return;

        if (open.some((todo) => todo.id === id)) {
          useUi.getState().revealTodo(id);
        } else {
          useUi.getState().toast("那条待办已经不在了", { tone: "info" });
        }
      } catch {
        if (!disposed) {
          useUi.getState().toast("没能打开那条待办，请再试一次", { tone: "error" });
        }
      }
    });

    return () => {
      disposed = true;
      void pending.then((unlisten) => unlisten());
    };
  }, [queryClient]);

  const today = todayIso();

  return (
    <div className="flex h-full w-full overflow-hidden bg-bg text-ink">
      <Sidebar />

      <main className="relative flex min-w-0 flex-1 flex-col">
        <TitleBar />

        {/* 自绘标题栏的拖拽区 */}
        <div data-tauri-drag-region className="h-11 shrink-0" />

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[720px] px-7 pb-6">
            {view === "today" ? <TodayView /> : null}
            {view === "all" ? <AllView /> : null}
            {view === "later" ? <LaterView /> : null}
            {view === "done" ? <DoneView /> : null}
            {view === "stats" ? <StatsView /> : null}
          </div>
        </div>

        {view === "today" || view === "all" ? (
          <div className="shrink-0">
            <div className="mx-auto w-full max-w-[720px] px-7">
              <QuickAdd scheduledFor={view === "today" ? today : null} listId={quickAddListId} />
            </div>
          </div>
        ) : null}
      </main>

      <DetailDrawer />
      <TodoContextMenu />
      <CompletionDialog />
      <ProjectDialog />
      <Toasts />
    </div>
  );
}
