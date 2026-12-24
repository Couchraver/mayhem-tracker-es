import { Link } from "react-router-dom";
import type { ChampionData, PeakRecord } from "../lib/types";
import { getChampionName } from "../hooks/useChampions";
import { STAT_STYLE } from "../lib/live-stats";
import { MATCH_ROUTE } from "../lib/routes";
import ChampionIcon from "./ChampionIcon";
import { recordDate } from "./RecordCard";

// The highest each stat has been, each one opening the game it happened in,
// where the items and augments behind it are
export default function PeakStats({
  peaks,
  champData,
}: {
  peaks: PeakRecord[];
  champData: ChampionData;
}) {
  if (peaks.length === 0) {
    return (
      <div className="text-xs text-lol-text">
        They fill in with the games you play while the app is open.
      </div>
    );
  }
  return (
    <div className="grid gap-x-6 lg:grid-cols-2">
      {peaks.map(({ key, value, match }) => {
        const { label, icon, color, format } = STAT_STYLE[key];
        return (
          <Link
            key={key}
            to={`${MATCH_ROUTE}/${match.game_id}`}
            title="View match"
            className="grid grid-cols-[16px_minmax(0,1.2fr)_72px_24px_minmax(0,1fr)_auto] items-center gap-2.5 border-t border-lol-border/40 px-2 py-2 text-xs transition-colors hover:bg-white/5"
          >
            <img src={icon} alt="" className="h-4 w-4" />
            <span className="truncate text-lol-text">{label}</span>
            <span className="text-right text-base font-bold tabular-nums" style={{ color }}>
              {format(value)}
            </span>
            <ChampionIcon championId={match.champion_id} size={24} />
            <span className="truncate text-lol-text-bright">
              {getChampionName(champData, match.champion_id)}
            </span>
            <span className="text-lol-text">{recordDate(match.game_creation)}</span>
          </Link>
        );
      })}
    </div>
  );
}
