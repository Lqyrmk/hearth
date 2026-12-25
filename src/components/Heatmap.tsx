import { useMemo } from "react";
import { addDays, formatLong, formatWeekday, todayIso } from "@/domain/dates";
import { levelFor, monthLabels } from "@/domain/heatmap";
import type { DayCount, Heatmap as HeatmapModel, IsoDate } from "@/domain/types";

const GAP = 2;

/**
 * 52 周网格。颜色是固定档位，不随数据量漂移。
 * 格子宽度由容器等分（不是固定 px）：最小窗口 840 宽时也能完整放下，
 * 默认 1080 宽时格子自然变大，不必写断点。
 *
 * 月份标签必须和下方格子共用同一套列模板，并各自只跨「到下一个标签为止」的列：
 * 早先固定 span 4 会让第一个标签（去年的 12 月）和第二个标签重叠，被 grid 自动挤到上一行。
 */
export function Heatmap({ heatmap }: { heatmap: HeatmapModel }) {
  const columns = heatmap.weeks.length;
  const template = `repeat(${columns}, minmax(0, 1fr))`;

  /** 标签太窄时宁可留白，也不让两个月份挤在一起（例如区间起点落在 12 月下旬时）。 */
  const MIN_LABEL_SPAN = 3;

  const marks = useMemo(() => {
    const labels = monthLabels(heatmap.weeks);
    return labels
      .map((mark, index) => {
        const next = labels[index + 1]?.index ?? columns;
        return { ...mark, span: Math.max(1, next - mark.index) };
      })
      .filter((mark) => mark.span >= MIN_LABEL_SPAN);
  }, [heatmap.weeks, columns]);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-end gap-1.5">
        <span className="w-4 shrink-0" aria-hidden />
        <div
          className="grid h-4 flex-1 items-end"
          style={{ gridTemplateColumns: template, columnGap: GAP }}
        >
          {marks.map(({ index, label, span }) => (
            <span
              key={`${label}-${index}`}
              className="min-w-0 overflow-hidden whitespace-nowrap text-[10.5px] font-medium leading-none text-ink-faint"
              style={{ gridColumn: `${index + 1} / span ${span}` }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex gap-1.5">
        <div
          className="grid w-4 shrink-0 text-[9.5px] text-ink-faint"
          style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))", rowGap: GAP }}
          aria-hidden
        >
          {["一", "二", "三", "四", "五", "六", "日"].map((label, index) => (
            <span
              key={label}
              className="flex items-center justify-end pr-0.5 leading-none"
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
                className="heat-cell aspect-square w-full rounded-[3px] transition-opacity"
                style={{
                  background: `var(--heat-${cell.level})`,
                  opacity: cell.inRange ? 1 : 0.25,
                }}
                data-tip={
                  cell.inRange
                    ? `${formatLong(cell.date)} · ${
                        cell.count > 0
                          ? `新建 ${cell.created} 件 · 完成 ${cell.completed} 件`
                          : "没有记录"
                      }`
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
  const byDate = useMemo(() => new Map(counts.map((c) => [c.date, c])), [counts]);
  const days: IsoDate[] = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));

  return (
    <div className="flex items-end gap-1.5">
      {days.map((date) => {
        const day = byDate.get(date);
        const created = day?.created ?? 0;
        const completed = day?.completed ?? 0;
        const count = created + completed;
        const level = levelFor(count);
        const isToday = date === today;

        return (
          <div key={date} className="flex w-[26px] flex-col items-center gap-1">
            <div
              className="grid h-[26px] w-full place-items-center rounded-[5px] text-[10px] tnum"
              style={{
                background: `var(--heat-${level})`,
                color: level >= 3 ? "var(--on-ember)" : "var(--ink-soft)",
                boxShadow: isToday ? "0 0 0 1.5px var(--ember)" : undefined,
              }}
              title={`${formatLong(date)} · ${
                count > 0 ? `新建 ${created} 件 · 完成 ${completed} 件` : "没有记录"
              }`}
            >
              {/* 空白天也显示 0，和正数保持同一种读法 */}
              {count}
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
