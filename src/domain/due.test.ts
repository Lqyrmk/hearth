import { describe, expect, it } from "vitest";
import { completionBadge, dueTone, formatDueBadge } from "@/domain/due";

const TODAY = "2026-12-19";

describe("dueTone (open todos vs today)", () => {
  it("flags deadlines before today as overdue", () => {
    expect(dueTone("2026-12-17", TODAY)).toBe("overdue");
  });

  it("marks today and future deadlines", () => {
    expect(dueTone(TODAY, TODAY)).toBe("today");
    expect(dueTone("2026-12-20", TODAY)).toBe("upcoming");
  });

  it("returns none without a deadline", () => {
    expect(dueTone(null, TODAY)).toBe("none");
  });
});

describe("formatDueBadge", () => {
  it("prefixes deadline labels so they read differently from planned dates", () => {
    expect(formatDueBadge("2026-12-19", TODAY)).toBe("截止 · 今天");
    expect(formatDueBadge("2026-12-20", TODAY)).toBe("截止 · 明天");
    expect(formatDueBadge("2026-12-17", TODAY)).toBe("截止 · 逾期 2 天");
    expect(formatDueBadge("2027-01-05", TODAY)).toBe("截止 · 2027/1/5");
  });
});

describe("completionBadge (done todos vs due date)", () => {
  it("shows on-time when completed before or on the due date", () => {
    expect(completionBadge("2026-12-15", "2026-12-17")).toEqual({
      tone: "on-time",
      label: "按时完成",
    });
    expect(completionBadge("2026-12-17", "2026-12-17")).toEqual({
      tone: "on-time",
      label: "按时完成",
    });
  });

  it("shows how many days late when completed after the due date", () => {
    expect(completionBadge("2026-12-18", "2026-12-17")).toEqual({
      tone: "late",
      label: "逾期 1 天完成",
    });
    expect(completionBadge("2026-12-19", "2026-12-17")).toEqual({
      tone: "late",
      label: "逾期 2 天完成",
    });
  });

  it("compares the completion date, not today, with the due date", () => {
    // 过去按时完成：即使今天已经离截止日很远，也仍是按时完成。
    expect(completionBadge("2026-12-10", "2026-12-10")).toEqual({
      tone: "on-time",
      label: "按时完成",
    });
  });

  it("returns null without a due date or completion date", () => {
    expect(completionBadge("2026-12-15", null)).toBeNull();
    expect(completionBadge(null, "2026-12-17")).toBeNull();
  });
});
