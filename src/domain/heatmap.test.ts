import { describe, expect, it } from "vitest";
import { addDays } from "@/domain/dates";
import {
  bestStreak,
  buildHeatmap,
  currentStreak,
  levelFor,
  monthLabels,
} from "@/domain/heatmap";
import type { DayCount } from "@/domain/types";

describe("levelFor", () => {
  it("uses fixed buckets so colour meaning does not drift", () => {
    expect(levelFor(0)).toBe(0);
    expect(levelFor(1)).toBe(1);
    expect(levelFor(2)).toBe(2);
    expect(levelFor(3)).toBe(2);
    expect(levelFor(4)).toBe(3);
    expect(levelFor(6)).toBe(4);
    expect(levelFor(99)).toBe(4);
  });
});

describe("buildHeatmap", () => {
  // 2026-12-14 是周一，取正好四周
  const FROM = "2026-12-14";
  const TO = addDays(FROM, 27);
  const TODAY = "2026-12-20";

  it("builds a full rectangle of weeks starting on Monday", () => {
    const model = buildHeatmap([], FROM, TO, TODAY);

    expect(model.weeks).toHaveLength(4);
    for (const week of model.weeks) {
      expect(week.cells).toHaveLength(7);
    }
    expect(model.weeks[0]?.cells[0]?.date).toBe(FROM);
    expect(model.weeks[3]?.cells[6]?.date).toBe(TO);
  });

  it("pads the leading week with out-of-range cells", () => {
    // 从周三开始，首周前两格（周一、周二）应在区间外
    const model = buildHeatmap([], "2026-12-16", "2026-12-20", TODAY);
    const firstWeek = model.weeks[0];

    expect(firstWeek?.cells[0]?.inRange).toBe(false);
    expect(firstWeek?.cells[1]?.inRange).toBe(false);
    expect(firstWeek?.cells[2]?.inRange).toBe(true);
  });

  it("adds created and completed counts as separate activity units", () => {
    const counts: DayCount[] = [
      { date: "2026-12-15", created: 1, completed: 2 },
      { date: "2026-12-10", created: 4, completed: 5 }, // 区间外，不计入
    ];
    const model = buildHeatmap(counts, FROM, TO, TODAY);

    const cell = model.weeks[0]?.cells[1];
    expect(cell?.created).toBe(1);
    expect(cell?.completed).toBe(2);
    expect(cell?.count).toBe(3);
    expect(cell?.level).toBe(2);
    expect(model.total).toBe(3);
    expect(model.activeDays).toBe(1);
  });

  it("counts a day with only created todos as active", () => {
    const model = buildHeatmap(
      [{ date: "2026-12-15", created: 1, completed: 0 }],
      FROM,
      TO,
      TODAY,
    );

    const cell = model.weeks[0]?.cells[1];
    expect(cell?.count).toBe(1);
    expect(cell?.level).toBe(1);
    expect(model.activeDays).toBe(1);
  });
});

describe("monthLabels", () => {
  it("anchors each label to the week containing the 1st and keeps indexes increasing", () => {
    // 与 StatsView 相同的 52 周区间：2025-12-18 ~ 2026-12-17
    const model = buildHeatmap([], "2025-12-18", "2026-12-17", "2026-12-17");
    const labels = monthLabels(model.weeks);

    expect(labels).toHaveLength(13);
    expect(labels[0]).toEqual({ index: 0, label: "12月" });
    expect(labels[1]).toEqual({ index: 2, label: "1月" });
    expect(labels[labels.length - 1]).toEqual({ index: 50, label: "12月" });

    for (let i = 1; i < labels.length; i += 1) {
      expect(labels[i]?.index).toBeGreaterThan(labels[i - 1]?.index ?? -1);
    }
  });

  it("does not add a duplicate edge label when the range starts inside a month-start week", () => {
    // 2025-12-29 周一那一周同时包含 1 月 1 日，只标 1 月
    const model = buildHeatmap([], "2025-12-29", "2026-01-11", "2026-01-11");
    expect(monthLabels(model.weeks)).toEqual([{ index: 0, label: "1月" }]);
  });
});

describe("currentStreak", () => {
  const map = (dates: string[]) =>
    new Map(dates.map((date) => [date, { date, created: 1, completed: 0 }]));

  it("counts back from today", () => {
    expect(currentStreak(map(["2026-12-14", "2026-12-13", "2026-12-12"]), "2026-12-14")).toBe(3);
  });

  it("does not break when today is still empty", () => {
    expect(currentStreak(map(["2026-12-13", "2026-12-12"]), "2026-12-14")).toBe(2);
  });

  it("stops at the first gap", () => {
    expect(currentStreak(map(["2026-12-14", "2026-12-12"]), "2026-12-14")).toBe(1);
  });

  it("is zero without any activity", () => {
    expect(currentStreak(map([]), "2026-12-14")).toBe(0);
  });
});

describe("bestStreak", () => {
  it("finds the longest run anywhere", () => {
    const counts: DayCount[] = [
      { date: "2026-12-01", created: 1, completed: 0 },
      { date: "2026-12-02", created: 0, completed: 2 },
      { date: "2026-12-03", created: 1, completed: 0 },
      { date: "2026-12-10", created: 0, completed: 1 },
    ];
    expect(bestStreak(counts)).toBe(3);
  });

  it("is zero when empty", () => {
    expect(bestStreak([])).toBe(0);
  });
});
