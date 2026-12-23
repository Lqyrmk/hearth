import { describe, expect, it } from "vitest";
import {
  addDays,
  diffDays,
  endOfMonth,
  formatDue,
  formatFieldDate,
  formatMonthDay,
  parseIsoDate,
  startOfWeek,
  toIsoDate,
  todayIso,
} from "@/domain/dates";

describe("toIsoDate / parseIsoDate", () => {
  it("round-trips a local date", () => {
    const date = new Date(2026, 11, 14);
    expect(toIsoDate(date)).toBe("2026-12-14");
    expect(parseIsoDate("2026-12-14").getDate()).toBe(14);
  });

  it("uses local calendar day, not UTC", () => {
    // 本地 00:30 在东八区是前一天 UTC，不能被截断
    const local = new Date(2026, 0, 2, 0, 30);
    expect(toIsoDate(local)).toBe("2026-01-02");
  });

  it("throws on malformed input", () => {
    expect(() => parseIsoDate("2026-1-2")).toThrow();
    expect(() => parseIsoDate("nope")).toThrow();
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("handles leap day", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("diffDays", () => {
  it("is signed", () => {
    expect(diffDays("2026-12-16", "2026-12-14")).toBe(2);
    expect(diffDays("2026-12-12", "2026-12-14")).toBe(-2);
    expect(diffDays("2026-12-14", "2026-12-14")).toBe(0);
  });
});

describe("startOfWeek", () => {
  it("returns the Monday of the week", () => {
    // 2026-12-14 是周一
    expect(startOfWeek("2026-12-14")).toBe("2026-12-14");
    expect(startOfWeek("2026-12-16")).toBe("2026-12-14");
    // 2026-12-20 是周日，属于前一个周一起的那周
    expect(startOfWeek("2026-12-20")).toBe("2026-12-14");
  });
});

describe("endOfMonth", () => {
  it("handles 31 and 30 day months", () => {
    expect(endOfMonth("2026-12-05")).toBe("2026-12-31");
    expect(endOfMonth("2026-11-30")).toBe("2026-11-30");
    expect(endOfMonth("2026-02-01")).toBe("2026-02-28");
  });
});

describe("formatDue", () => {
  const today = "2026-12-14";

  it("names the near days", () => {
    expect(formatDue("2026-12-14", today)).toBe("今天");
    expect(formatDue("2026-12-15", today)).toBe("明天");
    expect(formatDue("2026-12-16", today)).toBe("后天");
  });

  it("counts overdue days", () => {
    expect(formatDue("2026-12-11", today)).toBe("逾期 3 天");
  });

  it("shows weekday within a week", () => {
    expect(formatDue("2026-12-18", today)).toBe("周五");
  });

  it("falls back to month/day beyond a week", () => {
    expect(formatDue("2026-12-30", today)).toBe("12/30");
  });
});

describe("formatFieldDate", () => {
  const today = "2026-12-23";

  it("prefixes today, tomorrow and the day after tomorrow", () => {
    expect(formatFieldDate("2026-12-23", today)).toBe("今天 · 12月23日 周三");
    expect(formatFieldDate("2026-12-24", today)).toBe("明天 · 12月24日 周四");
    expect(formatFieldDate("2026-12-25", today)).toBe("后天 · 12月25日 周五");
  });

  it("does not repeat the weekday for farther or past dates", () => {
    expect(formatFieldDate("2026-12-26", today)).toBe("12月26日 周六");
    expect(formatFieldDate("2026-12-20", today)).toBe("12月20日 周日");
  });

  it("keeps the year for dates outside the current year", () => {
    expect(formatFieldDate("2027-01-01", today)).toBe("2027年1月1日 周五");
    expect(formatFieldDate("2027-01-01", "2026-12-31")).toBe("明天 · 2027年1月1日 周五");
  });
});

describe("formatMonthDay", () => {
  it("omits the year within the same year", () => {
    expect(formatMonthDay("2026-03-05", "2026-12-14")).toBe("3/5");
  });

  it("keeps the year across years", () => {
    expect(formatMonthDay("2027-03-05", "2026-12-14")).toBe("2027/3/5");
  });
});

describe("todayIso", () => {
  it("accepts an injected clock", () => {
    expect(todayIso(new Date(2026, 6, 1))).toBe("2026-07-01");
  });
});
