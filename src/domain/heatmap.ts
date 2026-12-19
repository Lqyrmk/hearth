import { addDays, diffDays, startOfWeek, todayIso } from "./dates";
import type { DayCount, HeatCell, HeatLevel, HeatWeek, Heatmap, IsoDate } from "./types";

/**
 * 固定档位而不是"按最大值分位"：颜色含义不会随着数据变多而漂移。
 * 自用场景下一天有 1~5 次新建/完成是常态。
 */
export function levelFor(count: number): HeatLevel {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

/** 当天活跃次数 = 新建 + 完成（同一天新建并完成会记 2 次）。 */
export function activityTotal(day: Pick<DayCount, "created" | "completed">): number {
  return day.created + day.completed;
}

export function isActiveDay(day: Pick<DayCount, "created" | "completed">): boolean {
  return activityTotal(day) > 0;
}

export function toActivityMap(counts: DayCount[]): Map<IsoDate, DayCount> {
  return new Map(counts.map((day) => [day.date, day]));
}

/**
 * 生成周专栏（周一开始），首尾周用区间外的灰格补齐，保证是完整矩形。
 */
export function buildHeatmap(
  counts: DayCount[],
  from: IsoDate,
  to: IsoDate,
  today: IsoDate = todayIso(),
): Heatmap {
  const map = toActivityMap(counts);
  const weeks: HeatWeek[] = [];
  const firstMonday = startOfWeek(from);

  for (let weekStart = firstMonday; weekStart <= to; weekStart = addDays(weekStart, 7)) {
    const cells: HeatCell[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = addDays(weekStart, offset);
      const day = map.get(date);
      const created = day?.created ?? 0;
      const completed = day?.completed ?? 0;
      const count = created + completed;
      cells.push({
        date,
        count,
        created,
        completed,
        level: levelFor(count),
        inRange: date >= from && date <= to,
      });
    }
    weeks.push({ start: weekStart, cells });
  }

  const inRangeSame = counts.filter((c) => c.date >= from && c.date <= to);
  const total = inRangeSame.reduce((sum, c) => sum + activityTotal(c), 0);
  const activeDays = inRangeSame.filter(isActiveDay).length;

  return {
    weeks,
    total,
    activeDays,
    currentStreak: currentStreak(map, today),
    bestStreak: bestStreak(counts),
  };
}

/** 连续活跃天数。今天还没记录不算断，从昨天往前数。 */
export function currentStreak(map: Map<IsoDate, DayCount>, today: IsoDate): number {
  const active = (date: IsoDate) => {
    const day = map.get(date);
    return day !== undefined && isActiveDay(day);
  };

  let cursor = today;
  if (!active(cursor)) cursor = addDays(cursor, -1);

  let streak = 0;
  while (active(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function bestStreak(counts: DayCount[]): number {
  const active = counts
    .filter(isActiveDay)
    .map((c) => c.date)
    .sort();

  let best = 0;
  let run = 0;
  let previous: IsoDate | null = null;

  for (const date of active) {
    run = previous !== null && diffDays(date, previous) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

/**
 * 月份标签放在包含每月 1 号的那一列；区间开头不足一个月的首周补一个初始标签。
 * 返回的列号严格递增，组件据此按「到下一个标签为止」计算跨列，标签之间不会重叠换行。
 */
export function monthLabels(weeks: HeatWeek[]): { index: number; label: string }[] {
  const labels: { index: number; label: string }[] = [];

  weeks.forEach((week, index) => {
    const dayOne = week.cells.find((cell) => cell.inRange && cell.date.endsWith("-01"));
    if (dayOne) {
      labels.push({ index, label: `${Number(dayOne.date.slice(5, 7))}月` });
      return;
    }

    if (index === 0) {
      const first = week.cells.find((cell) => cell.inRange);
      if (first) labels.push({ index: 0, label: `${Number(first.date.slice(5, 7))}月` });
    }
  });

  return labels;
}
