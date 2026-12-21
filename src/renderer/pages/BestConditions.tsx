import { useEffect } from "react";
import { useIpc } from "../hooks/useIpc";
import { useViewState } from "../hooks/useViewState";
import type { ConditionRow, PlayConditions } from "../lib/types";
import QueueSelect from "../components/QueueSelect";
import { LOCALE, formatDecimal, formatPercent } from "../lib/format";

// Below this many games a row is shown but dimmed, and can't be the best of its
// group: a handful of games says more about luck than about conditions
const MIN_GAMES = 30;
const SOLID_GAMES = 50;

function rate(row: ConditionRow): number {
  return row.games > 0 ? row.wins / row.games : 0;
}

// The row of a group with the highest win rate, out of those with enough games
function best(rows: ConditionRow[]): ConditionRow | null {
  const eligible = rows.filter((r) => r.games >= MIN_GAMES);
  if (eligible.length < 2) return null;
  return eligible.reduce((a, b) => (rate(b) > rate(a) ? b : a));
}

export default function BestConditions() {
  const [queue, setQueue] = useViewState<number | undefined>("best.queue", undefined);
  const { data, refetch } = useIpc<PlayConditions>(
    () => window.api.getPlayConditions(queue),
    [queue],
  );

  useEffect(() => window.api.onGamesUpdated(() => refetch()), [refetch]);

  if (!data) return <div className="mt-20 text-center text-lol-text">Loading...</div>;

  const highlights = data.groups.flatMap((group) => {
    const top = best(group.rows);
    return top ? [{ title: group.title, row: top }] : [];
  });
  const find = (label: string) =>
    data.groups.flatMap((g) => g.rows).find((r) => r.label === label && r.games >= MIN_GAMES);
  const afterWin = find("After a win");
  const afterLoss = find("After a loss");
  const late = find("8th or later");
  // Within three points is too close to call either way
  const noTilt = afterWin && afterLoss && rate(afterWin) - rate(afterLoss) < 0.03;
  const noFatigue = late && rate(late) >= data.winRate - 0.01;

  return (
    <div className="max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-lol-text-bright">Your Best</h1>
          <p className="text-xs text-lol-text">
            <span>{`${data.games.toLocaleString(LOCALE)} games`}</span>{" "}
            <span>{`· the dashed line is your average: ${formatPercent(data.winRate, 0)}`}</span>
          </p>
        </div>
        <QueueSelect value={queue} onChange={setQueue} />
      </div>

      {highlights.length > 0 && (
        <div className="rounded-xl border border-spark/40 bg-lol-card p-4">
          <h2 className="mb-2 text-sm font-semibold text-spark">Where you win the most</h2>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {highlights.map(({ title, row }) => (
              <div key={title}>
                <div className="text-[11px] uppercase tracking-wider text-lol-text">{title}</div>
                <div className="text-sm text-lol-text-bright">
                  <span>{isNamedDuo(row.label) ? <DuoLabel label={row.label} /> : row.label}</span>
                  <span className="ml-1.5 font-semibold text-spark">
                    {formatPercent(rate(row), 0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {(noTilt || noFatigue) && (
            <div className="mt-3 space-y-0.5 text-xs text-lol-text">
              {noTilt && <p>Losing one doesn't bring you down: you win as much after a loss.</p>}
              {noFatigue && (
                <p>Long sittings don't wear you out: you play as well from the 8th game on.</p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {data.groups.map((group) => (
          <ConditionCard
            key={group.title}
            title={group.title}
            rows={group.rows}
            average={data.winRate}
            top={best(group.rows)}
          />
        ))}
      </div>

      <p className="text-xs text-lol-text">
        None of these is sure: a few games either way move them a lot. Rows with fewer than 50 games
        are dimmed, and only rows with 30 or more can be the best of their group.
      </p>
    </div>
  );
}

function ConditionCard({
  title,
  rows,
  average,
  top,
}: {
  title: string;
  rows: ConditionRow[];
  average: number;
  top: ConditionRow | null;
}) {
  const sorted = [...rows].sort((a, b) => b.games - a.games);

  return (
    <div className="rounded-xl border border-lol-border/60 bg-lol-card p-4">
      <h2 className="mb-3 text-sm font-semibold text-lol-text-bright">{title}</h2>
      <div className="space-y-2">
        {sorted.map((row) => {
          const isTop = row === top;
          return (
            <div
              key={row.label}
              className={`grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3rem_5.5rem] items-center gap-3 text-xs ${
                row.games < SOLID_GAMES ? "opacity-55" : ""
              }`}
              title={
                row.avgScore != null
                  ? `Your average score: ${formatDecimal(row.avgScore)}`
                  : undefined
              }
            >
              <span
                className={`truncate ${isTop ? "font-semibold text-spark" : "text-lol-text-bright"}`}
              >
                {isNamedDuo(row.label) ? <DuoLabel label={row.label} /> : row.label}
              </span>
              <div className="stat-track relative h-3">
                <div
                  className="stat-fill"
                  style={{
                    width: `${rate(row) * 100}%`,
                    ["--bar" as string]: isTop ? "var(--color-spark)" : "var(--color-lol-gold)",
                  }}
                />
                <span
                  className="absolute -inset-y-1 border-l border-dashed border-lol-text-bright/70"
                  style={{ left: `${average * 100}%` }}
                />
              </div>
              <span
                className={`text-right font-semibold tabular-nums ${isTop ? "text-spark" : "text-lol-text-bright"}`}
              >
                {formatPercent(rate(row), 0)}
              </span>
              <span className="text-right tabular-nums text-lol-text">
                {`${row.games.toLocaleString(LOCALE)} games`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// A duo with one friend in particular, as opposed to the row for everyone else
function isNamedDuo(label: string): boolean {
  return label.startsWith("Duo with ") && label !== "Duo with someone else";
}

// The friend's name stays as it is; only the words around it are translated
function DuoLabel({ label }: { label: string }) {
  return (
    <>
      <span>Duo with</span> <bdi>{label.slice("Duo with ".length)}</bdi>
    </>
  );
}
