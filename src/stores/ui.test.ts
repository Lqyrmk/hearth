import { beforeEach, describe, expect, it } from "vitest";
import { useUi } from "@/stores/ui";

describe("toast store", () => {
  beforeEach(() => {
    useUi.setState({ toasts: [] });
  });

  it("defaults to info tone with a six-second lifetime", () => {
    useUi.getState().toast("普通提示");

    const [toast] = useUi.getState().toasts;
    expect(toast?.tone).toBe("info");
    expect(toast?.durationMs).toBe(6000);
    expect(toast?.action).toBeUndefined();
  });

  it("keeps a longer lifetime for errors and preserves the undo action", () => {
    const run = () => undefined;
    useUi.getState().toast("没成功", { tone: "error", action: { label: "撤销", run } });

    const [toast] = useUi.getState().toasts;
    expect(toast?.tone).toBe("error");
    expect(toast?.durationMs).toBe(8000);
    expect(toast?.action?.label).toBe("撤销");
  });

  it("replaces an older toast with the same key", () => {
    useUi.getState().toast("已完成", { tone: "success", key: "todo:1" });
    useUi.getState().toast("已恢复为未完成", { tone: "info", key: "todo:1" });

    const toasts = useUi.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.message).toBe("已恢复为未完成");
    expect(toasts[0]?.tone).toBe("info");
  });

  it("keeps at most the three newest toasts", () => {
    for (const message of ["第一条", "第二条", "第三条", "第四条"]) {
      useUi.getState().toast(message, { key: message });
    }

    expect(useUi.getState().toasts.map((toast) => toast.message)).toEqual([
      "第二条",
      "第三条",
      "第四条",
    ]);
  });

  it("dismisses only the requested toast", () => {
    useUi.getState().toast("保留");
    useUi.getState().toast("移除");
    const target = useUi.getState().toasts.find((toast) => toast.message === "移除");

    if (target) useUi.getState().dismissToast(target.id);

    expect(useUi.getState().toasts.map((toast) => toast.message)).toEqual(["保留"]);
  });
});

describe("context menu store", () => {
  beforeEach(() => {
    useUi.setState({
      view: "today",
      listFilter: null,
      selectedId: null,
      detailId: null,
      contextMenu: null,
    });
  });

  it("opens the menu on the clicked row and selects it", () => {
    useUi.getState().openContextMenu("todo-1", 120, 90);

    expect(useUi.getState().contextMenu).toEqual({ todoId: "todo-1", x: 120, y: 90 });
    expect(useUi.getState().selectedId).toBe("todo-1");
  });

  it("closes the menu when the detail drawer opens", () => {
    useUi.getState().openContextMenu("todo-1", 120, 90);
    useUi.getState().openDetail("todo-1");

    expect(useUi.getState().contextMenu).toBeNull();
    expect(useUi.getState().detailId).toBe("todo-1");
  });

  it("closes the menu on view, filter and selection changes", () => {
    const ui = useUi.getState();

    ui.openContextMenu("todo-1", 120, 90);
    ui.setView("all");
    expect(useUi.getState().contextMenu).toBeNull();

    ui.openContextMenu("todo-1", 120, 90);
    ui.setListFilter("list-1");
    expect(useUi.getState().contextMenu).toBeNull();

    ui.openContextMenu("todo-1", 120, 90);
    ui.select("todo-2");
    expect(useUi.getState().contextMenu).toBeNull();
  });

  it("keeps the current selection when the menu is dismissed", () => {
    useUi.getState().openContextMenu("todo-1", 120, 90);
    useUi.getState().closeContextMenu();

    expect(useUi.getState().contextMenu).toBeNull();
    expect(useUi.getState().selectedId).toBe("todo-1");
  });
});

describe("project editor store", () => {
  beforeEach(() => {
    useUi.setState({ projectEditor: null, contextMenu: null });
  });

  it("opens for creation with a null list id and closes again", () => {
    useUi.getState().openProjectEditor(null);
    expect(useUi.getState().projectEditor).toEqual({ listId: null });

    useUi.getState().closeProjectEditor();
    expect(useUi.getState().projectEditor).toBeNull();
  });

  it("opens for an existing list and closes any open context menu", () => {
    useUi.getState().openContextMenu("todo-1", 120, 90);
    useUi.getState().openProjectEditor("list-1");

    expect(useUi.getState().projectEditor).toEqual({ listId: "list-1" });
    expect(useUi.getState().contextMenu).toBeNull();
  });
});
