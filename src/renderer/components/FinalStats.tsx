import type { FinalStat } from "../lib/types";
import { STAT_STYLE } from "../lib/live-stats";

// Our champion's own stats as the game ended
export default function FinalStats({ stats }: { stats: FinalStat[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {stats.map((stat) => (
        <StatTile key={stat.key} stat={stat} />
      ))}
    </div>
  );
}

function StatTile({ stat }: { stat: FinalStat }) {
  const { label, icon, color, format } = STAT_STYLE[stat.key];
  const value = format(stat.value);
  const peak = format(stat.peak);
  return (
    <div
      className={`rounded-lg border px-3 py-2 ${
        stat.record ? "border-lol-gold/60 bg-lol-gold/10" : "border-lol-border/60 bg-white/[0.02]"
      }`}
    >
      <div className="flex items-center gap-1.5 text-[11px] text-lol-text">
        <img src={icon} alt="" className="h-4 w-4 shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-0.5 text-lg font-bold leading-tight tabular-nums" style={{ color }}>
        {value}
      </div>
      <div className="flex min-h-4 flex-wrap gap-x-2 text-[11px] text-lol-text">
        {stat.record && <span className="font-semibold text-lol-gold">Your record</span>}
        {peak !== value && <span>{`peak: ${peak}`}</span>}
      </div>
    </div>
  );
}
