import { describe, expect, it } from "vitest";
import {
  formatScheduledBadge,
  resolveScheduleConflict,
  scheduleChange,
  scheduleConflict,
} from "@/domain/schedule";
import { makeTodo } from "@/test/factories";

const TODAY = "2026-12-22";

describe("scheduleChange", () => {
  it("fills the deadline when both dates are empty", () => {
    const todo = makeTodo({ id: "a" });
    expect(scheduleChange(todo, "2026-12-25")).toEqual({
      scheduledFor: "2026-12-25",
      dueAt: "2026-12-25",
    });
  });

  it("never overwrites an existing deadline", () => {
    const todo = makeTodo({ id: "a", dueAt: "2026-12-30" });
    expect(scheduleChange(todo, "2026-12-25")).toEqual({ scheduledFor: "2026-12-25" });
  });

  it("only changes the scheduled day once a schedule already exists", () => {
    const todo = makeTodo({ id: "a", scheduledFor: TODAY });
    expect(scheduleChange(todo, "2026-12-25")).toEqual({ scheduledFor: "2026-12-25" });
  });

  it("does not touch the deadline when clearing the schedule", () => {
    const todo = makeTodo({ id: "a", scheduledFor: TODAY });
    expect(scheduleChange(todo, null)).toEqual({ scheduledFor: null });
  });
});

describe("scheduleConflict", () => {
  it("flags only a planned day later than the deadline", () => {
    expect(
      scheduleConflict(makeTodo({ id: "a", scheduledFor: "2026-12-28", dueAt: "2026-12-25" })),
    ).toEqual({ scheduledFor: "2026-12-28", dueAt: "2026-12-25" });
    expect(
      scheduleConflict(makeTodo({ id: "a", scheduledFor: "2026-12-25", dueAt: "2026-12-25" })),
    ).toBeNull();
    expect(
      scheduleConflict(makeTodo({ id: "a", scheduledFor: "2026-12-24", dueAt: "2026-12-25" })),
    ).toBeNull();
    expect(scheduleConflict(makeTodo({ id: "a", scheduledFor: "2026-12-28" }))).toBeNull();
    expect(scheduleConflict(makeTodo({ id: "a", dueAt: "2026-12-25" }))).toBeNull();
  });
});

describe("resolveScheduleConflict", () => {
  const conflictTodo = makeTodo({
    id: "a",
    scheduledFor: "2026-12-28",
    dueAt: "2026-12-25",
  });

  it("can move the deadline to the planned day", () => {
    expect(resolveScheduleConflict(conflictTodo, "extend-due")).toEqual({ dueAt: "2026-12-28" });
  });

  it("can move the planned day to the deadline", () => {
    expect(resolveScheduleConflict(conflictTodo, "advance-schedule")).toEqual({
      scheduledFor: "2026-12-25",
    });
  });

  it("returns no patch when the dates do not conflict", () => {
    const ok = makeTodo({ id: "a", scheduledFor: "2026-12-25", dueAt: "2026-12-25" });
    expect(resolveScheduleConflict(ok, "extend-due")).toBeNull();
    expect(resolveScheduleConflict(ok, "advance-schedule")).toBeNull();
  });
});

describe("formatScheduledBadge", () => {
  it("uses relative words for today and the next two days", () => {
    expect(formatScheduledBadge("2026-12-22", TODAY)).toBe("安排 · 今天");
    expect(formatScheduledBadge("2026-12-23", TODAY)).toBe("安排 · 明天");
    expect(formatScheduledBadge("2026-12-24", TODAY)).toBe("安排 · 后天");
  });

  it("uses the weekday within the coming week", () => {
    expect(formatScheduledBadge("2026-12-25", TODAY)).toBe("安排 · 周五");
  });

  it("uses a date for farther or past days, never overdue wording", () => {
    expect(formatScheduledBadge("2027-01-05", TODAY)).toBe("安排 · 2027/1/5");
    expect(formatScheduledBadge("2026-12-20", TODAY)).toBe("安排 · 12/20");
  });
});
