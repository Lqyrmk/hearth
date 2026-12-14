import { addDays, diffDays, startOfWeek, todayIso } from "./dates";
import type { DayCount, HeatCell, HeatLevel, HeatWeek, Heatmap, IsoDate } from "./types";

/**
 * 固定档位而不是"按最大值分位"：颜色含义不会随着数据变多而漂移。
 * 自用场景下一天完成 1~5 件是常态。
 */
export function levelFor(count: number): HeatLevel {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

export function toCountMap(counts: DayCount[]): Map<IsoDate, number> {
  return new Map(counts.map((c) => [c.date, c.count]));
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
  const map = toCountMap(counts);
  const weeks: HeatWeek[] = [];
  const firstMonday = startOfWeek(from);

  for (let weekStart = firstMonday; weekStart <= to; weekStart = addDays(weekStart, 7)) {
    const cells: HeatCell[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = addDays(weekStart, offset);
      const count = map.get(date) ?? 0;
      cells.push({
        date,
        count,
        level: levelFor(count),
        inRange: date >= from && date <= to,
      });
    }
    weeks.push({ start: weekStart, cells });
  }

  const inRangeSame = counts.filter((c) => c.date >= from && c.date <= to);
  const total = inRangeSame.reduce((sum, c) => sum + c.count, 0);
  const activeDays = inRangeSame.filter((c) => c.count > 0).length;

  return {
    weeks,
    total,
    activeDays,
    currentStreak: currentStreak(map, today),
    bestStreak: bestStreak(counts),
  };
}

/** 连续完成天数。今天还没完成不算断，从昨天往前数。 */
export function currentStreak(map: Map<IsoDate, number>, today: IsoDate): number {
  let cursor = today;
  if ((map.get(cursor) ?? 0) === 0) cursor = addDays(cursor, -1);

  let streak = 0;
  while ((map.get(cursor) ?? 0) > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function bestStreak(counts: DayCount[]): number {
  const active = counts
    .filter((c) => c.count > 0)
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

export function monthLabels(weeks: HeatWeek[]): { index: number; label: string }[] {
  const labels: { index: number; label: string }[] = [];
  let lastMonth = -1;

  weeks.forEach((week, index) => {
    const firstCell = week.cells[0];
    if (!firstCell) return;
    const month = Number(firstCell.date.slice(5, 7));
    if (month !== lastMonth) {
      // 同一格子里已经有标签就跳过，避免首尾挤在一起
      if (labels.length === 0 || index - (labels[labels.length - 1]?.index ?? 0) >= 2) {
        labels.push({ index, label: `${month}月` });
        lastMonth = month;
      }
    }
  });

  return labels;
}
