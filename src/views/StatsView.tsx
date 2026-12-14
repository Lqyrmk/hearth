import { useMemo } from "react";
import { HeatLegend, Heatmap } from "@/components/Heatmap";
import { useHeatmap } from "@/data/queries";
import { addDays, todayIso } from "@/domain/dates";
import { buildHeatmap } from "@/domain/heatmap";

export function StatsView() {
  const today = todayIso();
  const from = addDays(today, -364);

  const { data: counts = [] } = useHeatmap(from, today);

  const model = useMemo(() => buildHeatmap(counts, from, today, today), [counts, from, today]);

  return (
    <div className="anim-rise">
      <header className="mb-6 px-3 pt-2">
        <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-faint">
          Stats
        </span>
        <h1 className="mt-1.5 text-[26px] font-medium leading-none tracking-[-0.022em] text-ink">
          统计
        </h1>
        <p className="mt-2 text-[12.5px] text-ink-soft">最近 52 周的完成情况</p>
      </header>

      <div className="grid grid-cols-4 gap-2.5 px-3">
        <Stat label="连续完成" value={model.currentStreak} unit="天" />
        <Stat label="最长连续" value={model.bestStreak} unit="天" />
        <Stat label="累计完成" value={model.total} unit="件" />
        <Stat label="活跃天数" value={model.activeDays} unit="天" />
      </div>

      <div className="mt-6 rounded-xl border border-line bg-surface/60 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11.5px] text-ink-soft">热力图</span>
          <HeatLegend />
        </div>
        <Heatmap heatmap={model} />
      </div>
    </div>
  );
}

function Stat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface/60 px-3 py-2.5">
      <div className="text-[11px] text-ink-faint">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="tnum text-[20px] font-medium leading-none tracking-[-0.02em] text-ink">
          {value}
        </span>
        <span className="text-[10.5px] text-ink-faint">{unit}</span>
      </div>
    </div>
  );
}
