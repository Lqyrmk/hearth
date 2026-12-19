import { describe, expect, it } from "vitest";
import {
  buildAll,
  buildLater,
  buildToday,
  openCountsByList,
  overdueCount,
} from "@/domain/today";
import { makeTodo } from "@/test/factories";

const TODAY = "2026-12-14";
const MONTH_END = "2026-12-31";

describe("buildToday", () => {
  it("splits leftovers / scheduled / due", () => {
    const todos = [
      makeTodo({ id: "leftover", scheduledFor: "2026-12-10" }),
      makeTodo({ id: "scheduled", scheduledFor: TODAY, position: 2 }),
      makeTodo({ id: "due", dueAt: TODAY }),
      makeTodo({ id: "later", dueAt: "2026-12-20" }),
    ];

    const view = buildToday(todos, TODAY);

    expect(view.leftovers.map((t) => t.id)).toEqual(["leftover"]);
    expect(view.scheduled.map((t) => t.id)).toEqual(["scheduled"]);
    expect(view.due.map((t) => t.id)).toEqual(["due"]);
  });

  it("keeps a todo that is both scheduled today and due today in scheduled only", () => {
    const todo = makeTodo({ id: "both", scheduledFor: TODAY, dueAt: TODAY });
    const view = buildToday([todo], TODAY);

    expect(view.scheduled).toHaveLength(1);
    expect(view.due).toHaveLength(0);
  });

  it("never lists the same todo twice across groups", () => {
    // 排在过去、同时又逾期：只属于「遗留」，不能再出现在「到期」
    const todo = makeTodo({
      id: "overdue-leftover",
      scheduledFor: "2026-12-10",
      dueAt: "2026-12-12",
    });
    const view = buildToday([todo], TODAY);

    expect(view.leftovers.map((t) => t.id)).toEqual(["overdue-leftover"]);
    expect(view.due).toHaveLength(0);
  });

  it("still surfaces a today-due todo that was scheduled for later", () => {
    const todo = makeTodo({
      id: "due-early",
      scheduledFor: "2026-12-20",
      dueAt: TODAY,
    });
    const view = buildToday([todo], TODAY);

    expect(view.due.map((t) => t.id)).toEqual(["due-early"]);
  });

  it("orders scheduled by position", () => {
    const todos = [
      makeTodo({ id: "c", scheduledFor: TODAY, position: 3 }),
      makeTodo({ id: "a", scheduledFor: TODAY, position: 1 }),
      makeTodo({ id: "b", scheduledFor: TODAY, position: 2 }),
    ];

    expect(buildToday(todos, TODAY).scheduled.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });

  it("orders due by date", () => {
    const todos = [
      makeTodo({ id: "late", dueAt: "2026-12-14" }),
      makeTodo({ id: "early", dueAt: "2026-12-01" }),
    ];

    expect(buildToday(todos, TODAY).due.map((t) => t.id)).toEqual(["early", "late"]);
  });

  it("excludes done and soft-deleted", () => {
    const todos = [
      makeTodo({ id: "done", scheduledFor: TODAY, status: "done" }),
      makeTodo({ id: "deleted", scheduledFor: TODAY, deletedAt: "2026-12-13T00:00:00.000Z" }),
    ];

    const view = buildToday(todos, TODAY);
    expect(view.scheduled).toHaveLength(0);
  });

  it("does not treat future due dates as due", () => {
    const todos = [makeTodo({ id: "future", dueAt: "2026-12-15" })];
    expect(buildToday(todos, TODAY).due).toHaveLength(0);
  });
});

describe("overdueCount", () => {
  it("counts only strictly past open items", () => {
    const todos = [
      makeTodo({ id: "past", dueAt: "2026-12-13" }),
      makeTodo({ id: "today", dueAt: TODAY }),
      makeTodo({ id: "done", dueAt: "2026-12-01", status: "done" }),
    ];

    expect(overdueCount(todos, TODAY)).toBe(1);
  });
});

describe("openCountsByList", () => {
  it("counts open, live todos per list and ignores done, deleted and unfiled", () => {
    const todos = [
      makeTodo({ id: "a", listId: "work" }),
      makeTodo({ id: "b", listId: "work" }),
      makeTodo({ id: "c", listId: "life" }),
      makeTodo({ id: "done", listId: "work", status: "done" }),
      makeTodo({ id: "deleted", listId: "work", deletedAt: "2026-12-13T00:00:00.000Z" }),
      makeTodo({ id: "unfiled" }),
    ];

    const counts = openCountsByList(todos);
    expect(counts.get("work")).toBe(2);
    expect(counts.get("life")).toBe(1);
    expect(counts.has("study")).toBe(false);
    expect(counts.size).toBe(2);
  });
});

describe("buildLater", () => {
  it("keeps only things beyond the month end", () => {
    const todos = [
      makeTodo({ id: "later", dueAt: "2027-01-10" }),
      makeTodo({ id: "thisMonth", dueAt: TODAY }),
      makeTodo({ id: "scheduled", scheduledFor: "2027-02-01" }),
      makeTodo({ id: "undated" }),
    ];

    expect(buildLater(todos, MONTH_END).map((t) => t.id)).toEqual(["later", "scheduled"]);
  });
});

describe("buildAll", () => {
  it("puts dated items first and undated at the bottom, newest first", () => {
    const todos = [
      makeTodo({ id: "undated-old", createdAt: "2026-01-01T00:00:00.000Z" }),
      makeTodo({ id: "dated", dueAt: "2026-12-20" }),
      makeTodo({ id: "undated-new", createdAt: "2026-06-01T00:00:00.000Z" }),
    ];

    expect(buildAll(todos).map((t) => t.id)).toEqual(["dated", "undated-new", "undated-old"]);
  });

  it("filters out done items", () => {
    const todos = [makeTodo({ id: "done", status: "done" })];
    expect(buildAll(todos)).toHaveLength(0);
  });
});
