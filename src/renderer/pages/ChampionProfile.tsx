import { useEffect, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useIpc } from "../hooks/useIpc";
import { useKeepScroll } from "../hooks/useKeepScroll";
import { getChampionName, useChampionData } from "../hooks/useChampions";
import type { ChampionStats, MatchListItem } from "../lib/types";
import { MATCH_ROUTE } from "../lib/routes";
import {
  LOCALE,
  formatCompact,
  formatDecimal,
  formatDuration,
  formatTimeAgo,
  kdaColor,
  kdaRatio,
  scoreColor,
} from "../lib/format";
import BackButton from "../components/BackButton";
import ChampionIcon from "../components/ChampionIcon";
import Kda from "../components/Kda";
import WinRateBar from "../components/WinRateBar";
import { ScoreBadge } from "../components/ScoreCell";

interface ChampionPage {
  stats: ChampionStats | null;
  matches: MatchListItem[];
  // Over every champion, for something to read this one's score against
  averageScore: number | null;
}

async function load(championId: number): Promise<ChampionPage> {
  const [all, history, dashboard] = await Promise.all([
    window.api.getChampionStats(),
    // More games than anyone has on one champion: the page lists all of them
    window.api.getChampionMatchHistory(championId, 5_000, 0),
    window.api.getDashboard(),
  ]);
  return {
    stats: all.find((c) => c.champion_id === championId) ?? null,
    matches: history.matches.filter((m) => !m.is_remake),
    averageScore: dashboard.avgScore,
  };
}

// How we do on one champion, opened from any game we played it in
export default function ChampionProfile() {
  const championId = Number(useParams().championId);
  const champData = useChampionData();
  const { data, refetch } = useIpc<ChampionPage>(() => load(championId), [championId]);
  useKeepScroll(data != null);

  useEffect(() => window.api.onGamesUpdated(() => refetch()), [refetch]);

  if (!data) return <div className="mt-20 text-center text-lol-text">Loading...</div>;

  const { stats, matches, averageScore } = data;
  const name = getChampionName(champData, championId);

  return (
    <div className="max-w-5xl space-y-4">
      <BackButton />

      <div className="flex items-center gap-3">
        <ChampionIcon championId={championId} size={56} />
        <div>
          <h1 className="text-xl font-bold text-lol-text-bright">{name}</h1>
          <span className="text-sm text-lol-text">
            {`${matches.length.toLocaleString(LOCALE)} ${matches.length === 1 ? "game" : "games"}`}
          </span>
        </div>
      </div>

      {stats && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] rounded-xl border border-lol-border/60 bg-lol-card py-1">
            <Stat label="Results">
              <span className="text-lol-win">{stats.wins.toLocaleString(LOCALE)}W</span>{" "}
              <span className="text-lol-loss/80">
                {(stats.games - stats.wins).toLocaleString(LOCALE)}L
              </span>
              <div className="mt-1 font-normal">
                <WinRateBar wins={stats.wins} total={stats.games} />
              </div>
            </Stat>
            <Stat
              label="KDA"
              detail={
                <Kda
                  kills={formatDecimal(stats.avg_kills)}
                  deaths={formatDecimal(stats.avg_deaths)}
                  assists={formatDecimal(stats.avg_assists)}
                />
              }
            >
              <span
                className={kdaColor(
                  stats.deaths > 0
                    ? (stats.kills + stats.assists) / stats.deaths
                    : Number.POSITIVE_INFINITY,
                )}
              >
                {kdaRatio(stats.kills, stats.deaths, stats.assists)}
              </span>
            </Stat>
            <Stat
              label="Score"
              detail={
                averageScore != null
                  ? `${formatDecimal(averageScore)} with every champion`
                  : undefined
              }
            >
              <span className={stats.avg_score != null ? scoreColor(stats.avg_score) : ""}>
                {stats.avg_score != null ? formatDecimal(stats.avg_score) : "-"}
              </span>
            </Stat>
            <Stat label="Assists" detail="per game">
              {formatDecimal(stats.avg_assists)}
            </Stat>
            <Stat label="Healing" detail="per game">
              {formatCompact(stats.avg_heal)}
            </Stat>
          </div>

          <h2 className="pt-1 text-sm font-semibold text-lol-text-bright">
            {`Your games with ${name}`}
          </h2>
        </>
      )}

      {matches.length === 0 ? (
        <div className="rounded-xl border border-lol-border/60 bg-lol-card p-8 text-center text-sm text-lol-text">
          No games
        </div>
      ) : (
        <div className="space-y-1">
          {matches.map((match) => (
            <div
              key={match.game_id}
              className="relative flex items-center gap-4 overflow-hidden rounded-lg border border-lol-border/60 bg-lol-card py-2 pl-4 pr-3 text-sm"
            >
              <span
                className={`absolute inset-y-0 left-0 w-1 ${match.win ? "bg-lol-win" : "bg-lol-loss"}`}
              />
              <span
                className={`w-8 shrink-0 text-xs font-bold ${match.win ? "text-lol-win" : "text-lol-loss"}`}
              >
                {match.win ? "WIN" : "LOSS"}
              </span>
              <span className="w-28 shrink-0 text-lol-text-bright">
                <Kda kills={match.kills} deaths={match.deaths} assists={match.assists} />
              </span>
              <span className="flex w-24 shrink-0 items-center gap-2">
                {match.score != null && (
                  <span className={`font-semibold tabular-nums ${scoreColor(match.score)}`}>
                    {formatDecimal(match.score)}
                  </span>
                )}
                {match.score_badge && <ScoreBadge badge={match.score_badge} />}
              </span>
              <span className="ml-auto shrink-0 text-xs tabular-nums text-lol-text">
                {formatDuration(match.game_duration)}
              </span>
              <span className="w-20 shrink-0 text-right text-xs text-lol-text">
                {formatTimeAgo(match.game_creation)}
              </span>
              <Link to={`${MATCH_ROUTE}/${match.game_id}`} className="btn small quiet">
                View card
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  detail,
  children,
}: {
  label: string;
  detail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 px-4 py-2.5">
      <div className="text-[11px] uppercase tracking-wider text-lol-text">{label}</div>
      <div className="text-xl font-bold text-lol-text-bright">{children}</div>
      {detail && <div className="mt-0.5 text-xs text-lol-text">{detail}</div>}
    </div>
  );
}
