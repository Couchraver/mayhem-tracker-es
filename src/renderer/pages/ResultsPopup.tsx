import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import type { GameRecap } from "../lib/types";
import { getChampionName, useChampionData } from "../hooks/useChampions";
import { LOCALE, formatDecimal, scoreColor } from "../lib/format";
import { ordinal } from "../../shared/text";
import Kda from "../components/Kda";
import { XIcon } from "../components/icons";

// What the small window in the corner shows when a game ends: enough to not
// have to open anything, and one click to the rest.
export default function ResultsPopup() {
  const { gameId } = useParams<{ gameId: string }>();
  const champData = useChampionData();
  const [recap, setRecap] = useState<GameRecap | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    document.documentElement.classList.add("popup-window");
  }, []);

  useEffect(() => {
    void window.api.getGameRecap(Number(gameId)).then(setRecap);
  }, [gameId]);

  // The window stays hidden until this says how big to make it
  const drawn = recap != null && Object.keys(champData).length > 0;
  useLayoutEffect(() => {
    if (drawn && root.current) void window.api.placeResults(root.current.offsetHeight);
  }, [drawn]);

  if (!drawn) return null;

  const { game, stats, participants } = recap.detail;
  const self = participants.find((p) => p.puuid != null && p.puuid === game.puuid);
  const place =
    self &&
    1 +
      participants.filter((p) => p.totalDamageDealtToChampions > self.totalDamageDealtToChampions)
        .length;

  return (
    <div ref={root} className="relative w-full">
      <button
        onClick={() => window.api.openResults()}
        className="block w-full cursor-pointer rounded-xl border border-lol-gold/60 bg-lol-panel px-3.5 py-2.5 text-left hover:border-lol-gold"
      >
        <span
          className={`block text-base font-bold ${stats.win ? "text-lol-win" : "text-lol-loss"}`}
        >
          {stats.win ? "VICTORY" : "DEFEAT"}
        </span>
        <span className="block truncate text-[13px] text-lol-text-bright">
          {getChampionName(champData, stats.champion_id)}
          <span className="mx-1.5 text-lol-text/50">·</span>
          <Kda kills={stats.kills} deaths={stats.deaths} assists={stats.assists} />
        </span>
        <span className="mt-0.5 flex items-baseline gap-1.5 whitespace-nowrap text-xs text-lol-text">
          {recap.score != null && (
            <>
              <span>Score</span>
              <span className={`font-semibold ${scoreColor(recap.score)}`}>
                {formatDecimal(recap.score)}
              </span>
            </>
          )}
          {recap.scoreBadge && <span>{`· ${recap.scoreBadge}`}</span>}
          {place != null && (
            <>
              <span>·</span>
              <span>{`${ordinal(place, LOCALE)} in damage`}</span>
            </>
          )}
        </span>
        <span className="mt-1.5 block text-xs font-semibold text-lol-gold">See results</span>
      </button>
      <button
        onClick={() => window.api.dismissResults()}
        title="Close"
        aria-label="Close"
        className="absolute right-1.5 top-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-lol-text hover:bg-white/10 hover:text-lol-text-bright"
      >
        <XIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
