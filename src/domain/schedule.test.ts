import { describe, expect, it } from "vitest";
import { formatScheduledBadge, scheduleChange } from "@/domain/schedule";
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
