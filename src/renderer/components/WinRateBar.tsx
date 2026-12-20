import { winRateColor, winRatePercent } from "../lib/format";

interface WinRateBarProps {
  wins: number;
  total: number;
}

export default function WinRateBar({ wins, total }: WinRateBarProps) {
  const rate = total > 0 ? (wins / total) * 100 : 0;

  return (
    <div className="flex items-center gap-2">
      <div className="stat-track thin pair min-w-16 flex-1">
        <div
          className="stat-fill"
          style={{ width: `${rate}%`, ["--bar" as string]: "var(--color-lol-win)" }}
        />
        <div className="stat-fill soft" style={{ ["--bar" as string]: "var(--color-lol-loss)" }} />
      </div>
      <span
        className={`text-xs font-medium min-w-10 text-right tabular-nums ${winRateColor(wins, total)}`}
      >
        {winRatePercent(wins, total)}
      </span>
    </div>
  );
}
