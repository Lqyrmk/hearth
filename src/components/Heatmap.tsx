import { useMemo } from "react";
import { addDays, formatLong, formatWeekday, todayIso } from "@/domain/dates";
import { levelFor, monthLabels } from "@/domain/heatmap";
import type { DayCount, Heatmap as HeatmapModel, IsoDate } from "@/domain/types";

const GAP = 2;

/**
 * 52 周网格。颜色是固定档位，不随数据量漂移。
 * 格子宽度由容器等分（不是固定 px）：最小窗口 840 宽时也能完整放下，
 * 默认 1080 宽时格子自然变大，不必写断点。
 */
export function Heatmap({ heatmap }: { heatmap: HeatmapModel }) {
  const labels = useMemo(() => monthLabels(heatmap.weeks), [heatmap.weeks]);
  const columns = heatmap.weeks.length;
  const template = `repeat(${columns}, minmax(0, 1fr))`;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-1.5">
        <span className="w-[14px] shrink-0" aria-hidden />
        <div
          className="grid h-[13px] flex-1"
          style={{ gridTemplateColumns: template, columnGap: GAP }}
        >
          {labels.map(({ index, label }) => (
            <span
              key={`${label}-${index}`}
              className="whitespace-nowrap text-[10px] leading-none text-ink-faint"
              style={{ gridColumn: `${index + 1} / span 4` }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex gap-1.5">
        <div
          className="grid w-[14px] shrink-0"
          style={{ gridTemplateRows: "repeat(7, 1fr)" }}
          aria-hidden
        >
          {["一", "二", "三", "四", "五", "六", "日"].map((label, index) => (
            <span
              key={label}
              className="flex items-center justify-end pr-0.5 text-[9px] leading-none text-ink-faint"
            >
              {index % 2 === 0 ? label : ""}
            </span>
          ))}
        </div>

        <div
          className="grid flex-1"
          style={{
            gridTemplateColumns: template,
            gridTemplateRows: "repeat(7, auto)",
            gridAutoFlow: "column",
            columnGap: GAP,
            rowGap: GAP,
          }}
        >
          {heatmap.weeks.map((week) =>
            week.cells.map((cell) => (
              <div
                key={cell.date}
                className="heat-cell aspect-square w-full rounded-[2px] transition-opacity"
                style={{
                  background: `var(--heat-${cell.level})`,
                  opacity: cell.inRange ? 1 : 0.25,
                }}
                data-tip={
                  cell.inRange
                    ? `${formatLong(cell.date)} · ${cell.count > 0 ? `完成 ${cell.count} 件` : "没有记录"}`
                    : undefined
                }
              />
            )),
          )}
        </div>
      </div>
    </div>
  );
}

export function HeatLegend() {
  return (
    <div className="flex items-center gap-1.5 text-[10.5px] text-ink-faint">
      <span>少</span>
      {[0, 1, 2, 3, 4].map((level) => (
        <span
          key={level}
          className="size-[10px] rounded-[2.5px]"
          style={{ background: `var(--heat-${level})` }}
        />
      ))}
      <span>多</span>
    </div>
  );
}

/** 「今天」页顶部的一周小条，不用跳转就有反馈。 */
export function WeekStrip({ counts }: { counts: DayCount[] }) {
  const today = todayIso();
  const byDate = useMemo(() => new Map(counts.map((c) => [c.date, c.count])), [counts]);
  const days: IsoDate[] = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));

  return (
    <div className="flex items-end gap-1.5">
      {days.map((date) => {
        const count = byDate.get(date) ?? 0;
        const level = levelFor(count);
        const isToday = date === today;

        return (
          <div key={date} className="flex w-[26px] flex-col items-center gap-1">
            <div
              className="grid h-[26px] w-full place-items-center rounded-[5px] text-[10px] tnum"
              style={{
                background: `var(--heat-${level})`,
                color: level >= 3 ? "#fff" : "var(--ink-soft)",
                boxShadow: isToday ? "0 0 0 1.5px var(--ember)" : undefined,
              }}
              title={`${formatLong(date)} · 完成 ${count} 件`}
            >
              {count > 0 ? count : ""}
            </div>
            <span className="text-[9.5px] leading-none text-ink-faint">
              {formatWeekday(date).slice(1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
