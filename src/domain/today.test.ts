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
  it("splits overdue, leftovers and today, listing every todo once", () => {
    const todos = [
      makeTodo({ id: "overdue", dueAt: "2026-12-12" }),
      makeTodo({ id: "overdue-scheduled-today", scheduledFor: TODAY, dueAt: "2026-12-10" }),
      makeTodo({ id: "leftover", scheduledFor: "2026-12-10", dueAt: "2026-12-30" }),
      makeTodo({ id: "leftover-due-today", scheduledFor: "2026-12-10", dueAt: TODAY }),
      makeTodo({ id: "scheduled-today", scheduledFor: TODAY, position: 2 }),
      makeTodo({ id: "due-today", dueAt: TODAY, position: 3 }),
      makeTodo({ id: "both-today", scheduledFor: TODAY, dueAt: TODAY, position: 1 }),
      makeTodo({ id: "future-due-today", scheduledFor: "2026-12-20", dueAt: TODAY, position: 4 }),
      makeTodo({ id: "later", dueAt: "2026-12-20" }),
      makeTodo({ id: "undated" }),
    ];

    const view = buildToday(todos, TODAY);

    expect(view.overdue.map((t) => t.id)).toEqual(["overdue-scheduled-today", "overdue"]);
    expect(view.leftovers.map((t) => t.id)).toEqual(["leftover", "leftover-due-today"]);
    expect(view.today.map((t) => t.id)).toEqual([
      "both-today",
      "scheduled-today",
      "due-today",
      "future-due-today",
    ]);
    expect(view.overdue.length + view.leftovers.length + view.today.length).toBe(8);
  });

  it("puts a past-deadline todo in overdue no matter where it was scheduled", () => {
    const todo = makeTodo({ id: "a", scheduledFor: "2026-12-10", dueAt: "2026-12-12" });
    const view = buildToday([todo], TODAY);

    expect(view.overdue.map((t) => t.id)).toEqual(["a"]);
    expect(view.leftovers).toHaveLength(0);
    expect(view.today).toHaveLength(0);
  });

  it("keeps a past-scheduled, not-yet-overdue todo in leftovers even when due today", () => {
    const todo = makeTodo({ id: "a", scheduledFor: "2026-12-10", dueAt: TODAY });
    const view = buildToday([todo], TODAY);

    expect(view.leftovers.map((t) => t.id)).toEqual(["a"]);
    expect(view.today).toHaveLength(0);
  });

  it("surfaces a today-due todo that was scheduled for later or not scheduled", () => {
    const todos = [
      makeTodo({ id: "future-scheduled", scheduledFor: "2026-12-20", dueAt: TODAY, position: 2 }),
      makeTodo({ id: "unscheduled", dueAt: TODAY, position: 1 }),
    ];
    const view = buildToday(todos, TODAY);

    expect(view.today.map((t) => t.id)).toEqual(["unscheduled", "future-scheduled"]);
    expect(view.overdue).toHaveLength(0);
  });

  it("orders overdue and leftovers by date, and today by position", () => {
    const todos = [
      makeTodo({ id: "due-late", dueAt: "2026-12-13" }),
      makeTodo({ id: "due-early", dueAt: "2026-12-01" }),
      makeTodo({ id: "left-late", scheduledFor: "2026-12-12" }),
      makeTodo({ id: "left-early", scheduledFor: "2026-12-08" }),
      makeTodo({ id: "today-c", scheduledFor: TODAY, position: 3 }),
      makeTodo({ id: "today-a", dueAt: TODAY, position: 1 }),
      makeTodo({ id: "today-b", scheduledFor: TODAY, dueAt: TODAY, position: 2 }),
    ];
    const view = buildToday(todos, TODAY);

    expect(view.overdue.map((t) => t.id)).toEqual(["due-early", "due-late"]);
    expect(view.leftovers.map((t) => t.id)).toEqual(["left-early", "left-late"]);
    expect(view.today.map((t) => t.id)).toEqual(["today-a", "today-b", "today-c"]);
  });

  it("excludes done and soft-deleted", () => {
    const todos = [
      makeTodo({ id: "done", scheduledFor: TODAY, status: "done" }),
      makeTodo({ id: "deleted", scheduledFor: TODAY, deletedAt: "2026-12-13T00:00:00.000Z" }),
      makeTodo({ id: "done-overdue", dueAt: "2026-12-01", status: "done" }),
    ];

    const view = buildToday(todos, TODAY);
    expect(view.overdue).toHaveLength(0);
    expect(view.leftovers).toHaveLength(0);
    expect(view.today).toHaveLength(0);
  });

  it("leaves future-only and undated todos out of today", () => {
    const todos = [
      makeTodo({ id: "future-due", dueAt: "2026-12-15" }),
      makeTodo({ id: "future-scheduled", scheduledFor: "2026-12-15" }),
      makeTodo({ id: "undated" }),
    ];
    const view = buildToday(todos, TODAY);

    expect(view.overdue).toHaveLength(0);
    expect(view.leftovers).toHaveLength(0);
    expect(view.today).toHaveLength(0);
  });
});

describe("overdueCount", () => {
  it("counts strictly past open deadlines and matches the overdue group", () => {
    const todos = [
      makeTodo({ id: "past", dueAt: "2026-12-13" }),
      makeTodo({ id: "past-scheduled-today", scheduledFor: TODAY, dueAt: "2026-12-12" }),
      makeTodo({ id: "today", dueAt: TODAY }),
      makeTodo({ id: "done", dueAt: "2026-12-01", status: "done" }),
    ];

    expect(overdueCount(todos, TODAY)).toBe(2);
    expect(overdueCount(todos, TODAY)).toBe(buildToday(todos, TODAY).overdue.length);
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
