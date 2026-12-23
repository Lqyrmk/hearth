import { describe, expect, it } from "vitest";
import {
  addMonths,
  formatMonthLabel,
  monthGrid,
  moveCalendarDate,
  startOfMonth,
} from "@/domain/calendar";

describe("startOfMonth", () => {
  it("returns the first day of the same month", () => {
    expect(startOfMonth("2026-12-23")).toBe("2026-12-01");
  });
});

describe("addMonths", () => {
  it("crosses year boundaries in both directions", () => {
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2027-01-15", -1)).toBe("2026-12-15");
  });

  it("clamps to the last day of a shorter month", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
  });
});

describe("monthGrid", () => {
  it("starts on Monday and pads with adjacent months (Dec 2026, 5 weeks)", () => {
    const weeks = monthGrid("2026-12-23");

    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0]?.[0]).toEqual({ date: "2026-11-30", inMonth: false });
    expect(weeks[0]?.[1]).toEqual({ date: "2026-12-01", inMonth: true });
    expect(weeks[3]?.[2]).toEqual({ date: "2026-12-23", inMonth: true });
    expect(weeks[4]?.[3]).toEqual({ date: "2026-12-31", inMonth: true });
    expect(weeks[4]?.[4]).toEqual({ date: "2027-01-01", inMonth: false });
    expect(weeks[4]?.[6]).toEqual({ date: "2027-01-03", inMonth: false });
  });

  it("keeps 5 weeks when the month starts on Sunday (Feb 2026)", () => {
    const weeks = monthGrid("2026-02-10");

    expect(weeks).toHaveLength(5);
    expect(weeks[0]?.[0]).toEqual({ date: "2026-01-26", inMonth: false });
    expect(weeks[0]?.[6]).toEqual({ date: "2026-02-01", inMonth: true });
    expect(weeks[4]?.[6]).toEqual({ date: "2026-03-01", inMonth: false });
  });

  it("adds a sixth week only when the month needs it (Aug 2026)", () => {
    const weeks = monthGrid("2026-08-01");

    expect(weeks).toHaveLength(6);
    expect(weeks[0]?.[0]).toEqual({ date: "2026-07-27", inMonth: false });
    expect(weeks[5]?.[0]).toEqual({ date: "2026-08-31", inMonth: true });
    expect(weeks[5]?.[6]).toEqual({ date: "2026-09-06", inMonth: false });
  });

  it("handles leap-year February", () => {
    const weeks = monthGrid("2024-02-01");
    const dates = weeks.flat().filter((cell) => cell.inMonth).map((cell) => cell.date);

    expect(dates[0]).toBe("2024-02-01");
    expect(dates.at(-1)).toBe("2024-02-29");
    expect(dates).toHaveLength(29);
  });
});

describe("formatMonthLabel", () => {
  it("formats year and month in Chinese", () => {
    expect(formatMonthLabel("2026-12-23")).toBe("2026年12月");
    expect(formatMonthLabel("2027-01-01")).toBe("2027年1月");
  });
});

describe("moveCalendarDate", () => {
  it("moves by day and week", () => {
    expect(moveCalendarDate("2026-12-01", "ArrowLeft")).toBe("2026-11-30");
    expect(moveCalendarDate("2026-12-01", "ArrowRight")).toBe("2026-12-02");
    expect(moveCalendarDate("2026-12-23", "ArrowUp")).toBe("2026-12-16");
    expect(moveCalendarDate("2026-12-23", "ArrowDown")).toBe("2026-12-30");
  });

  it("jumps to Monday and Sunday of the current week", () => {
    expect(moveCalendarDate("2026-12-23", "Home")).toBe("2026-12-21");
    expect(moveCalendarDate("2026-12-23", "End")).toBe("2026-12-27");
    expect(moveCalendarDate("2026-12-27", "Home")).toBe("2026-12-21");
  });

  it("pages by month and clamps the day when needed", () => {
    expect(moveCalendarDate("2026-12-23", "PageDown")).toBe("2027-01-23");
    expect(moveCalendarDate("2026-12-23", "PageUp")).toBe("2026-11-23");
    expect(moveCalendarDate("2026-01-31", "PageDown")).toBe("2026-02-28");
    expect(moveCalendarDate("2026-03-31", "PageUp")).toBe("2026-02-28");
    expect(moveCalendarDate("2024-02-29", "PageUp")).toBe("2024-01-29");
  });
});
