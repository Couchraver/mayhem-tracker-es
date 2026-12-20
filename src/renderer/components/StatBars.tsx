import { formatCompact } from "../lib/format";

interface StatBarsProps {
  damage: number;
  taken: number;
  heal: number;
  // Highest value any player in that game reached, so bars are comparable
  max: { dmg: number; taken: number; heal: number };
  className?: string;
}

// Damage dealt / taken / healed, each as a share of the game's best.
export default function StatBars({ damage, taken, heal, max, className = "" }: StatBarsProps) {
  return (
    <div className={`shrink-0 space-y-0.5 ${className}`}>
      <StatBar value={damage} max={max.dmg} color="var(--color-red-400)" label="DMG" />
      <StatBar value={taken} max={max.taken} color="var(--color-sky-400)" label="TKN" />
      <StatBar value={heal} max={max.heal} color="var(--color-emerald-400)" label="HEL" />
    </div>
  );
}

function StatBar({
  value,
  max,
  color,
  label,
}: {
  value: number;
  max: number;
  color: string;
  label: string;
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] text-lol-text w-6 text-right shrink-0">{label}</span>
      <div className="stat-track h-3.5 flex-1">
        <div className="stat-fill soft" style={{ width: `${pct}%`, ["--bar" as string]: color }} />
        <span className="absolute inset-0 flex items-center justify-end pr-1 text-[10px] font-medium text-white/90 leading-none tabular-nums">
          {value > 0 ? formatCompact(value) : ""}
        </span>
      </div>
    </div>
  );
}
