import { describe, expect, it } from "vitest";
import { completionPromptFor, completionTimestampFor } from "@/domain/completion";
import { toIsoDate } from "@/domain/dates";
import { makeTodo } from "@/test/factories";

const TODAY = "2026-12-19";

describe("completionPromptFor", () => {
  it("prefers the planned day when it is before today", () => {
    const todo = makeTodo({
      id: "both",
      scheduledFor: "2026-12-15",
      dueAt: "2026-12-17",
    });

    expect(completionPromptFor(todo, TODAY)).toEqual({
      backfillDate: "2026-12-15",
      overdue: true,
    });
  });

  it("falls back to the deadline when the planned day is today or later", () => {
    const scheduledToday = makeTodo({
      id: "today",
      scheduledFor: TODAY,
      dueAt: "2026-12-16",
    });
    const scheduledLater = makeTodo({
      id: "later",
      scheduledFor: "2026-12-22",
      dueAt: "2026-12-16",
    });

    expect(completionPromptFor(scheduledToday, TODAY)).toEqual({
      backfillDate: "2026-12-16",
      overdue: true,
    });
    expect(completionPromptFor(scheduledLater, TODAY)).toEqual({
      backfillDate: "2026-12-16",
      overdue: true,
    });
  });

  it("still asks for a past planned day without a past deadline", () => {
    const pastPlanned = makeTodo({ id: "planned", scheduledFor: "2026-12-15" });
    const pastPlannedFutureDue = makeTodo({
      id: "planned-due",
      scheduledFor: "2026-12-15",
      dueAt: "2026-12-24",
    });

    expect(completionPromptFor(pastPlanned, TODAY)).toEqual({
      backfillDate: "2026-12-15",
      overdue: false,
    });
    expect(completionPromptFor(pastPlannedFutureDue, TODAY)).toEqual({
      backfillDate: "2026-12-15",
      overdue: false,
    });
  });

  it("does not ask when both dates are today or later", () => {
    expect(
      completionPromptFor(
        makeTodo({ id: "today", scheduledFor: TODAY, dueAt: TODAY }),
        TODAY,
      ),
    ).toBeNull();
    expect(completionPromptFor(makeTodo({ id: "future", dueAt: "2026-12-20" }), TODAY)).toBeNull();
    expect(completionPromptFor(makeTodo({ id: "undated" }), TODAY)).toBeNull();
  });
});

describe("completionTimestampFor", () => {
  it("keeps the click instant when completion counts today", () => {
    const clickedAt = new Date(2026, 11, 19, 14, 35, 20, 123);
    expect(completionTimestampFor("2026-12-19", clickedAt)).toBe(clickedAt.toISOString());
  });

  it("backfills the local date while keeping the local time of day", () => {
    const clickedAt = new Date(2026, 11, 19, 14, 35, 20, 123);
    const stamp = completionTimestampFor("2026-12-15", clickedAt);
    const backfilled = new Date(stamp);

    expect(toIsoDate(backfilled)).toBe("2026-12-15");
    expect(backfilled.getHours()).toBe(14);
    expect(backfilled.getMinutes()).toBe(35);
    expect(backfilled.getSeconds()).toBe(20);
    expect(backfilled.getMilliseconds()).toBe(123);
  });
});
