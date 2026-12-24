import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import type { GameCardData } from "../lib/types";
import { useChampionData } from "../hooks/useChampions";
import { useCardCapture, useLookupGrace } from "../hooks/useCardCapture";
import { formatDateTime, formatDuration } from "../lib/format";
import GameRecap from "../components/GameRecap";
import { APP_NAME } from "../../shared/app";
import SummonerIcon from "../components/SummonerIcon";

/**
 * A game's page on its own, with no menu and no scrolling: this route exists so
 * the main process can photograph it. It is the same recap the page draws, so an
 * exported image is what was on screen when the button was pressed.
 */
export default function GameCard() {
  const { gameId } = useParams<{ gameId: string }>();
  const [search] = useSearchParams();
  const id = Number(gameId);
  const validId = Number.isFinite(id);
  const champData = useChampionData();
  const [card, setCard] = useState<GameCardData | null>(null);
  const [puuids, setPuuids] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(
    validId ? null : "That game isn't in the database",
  );

  useEffect(() => {
    if (!validId) return;
    let active = true;
    Promise.all([window.api.getGameCard(id), window.api.getAllSummonerPuuids()]).then(
      ([result, ids]) => {
        if (!active) return;
        setPuuids(ids);
        if (result) setCard(result);
        else setError("That game isn't in the database");
      },
      (err) => {
        if (active) setError(err.message);
      },
    );
    return () => {
      active = false;
    };
  }, [id, validId]);

  const namesOverdue = useLookupGrace();
  const drawn =
    card != null && puuids != null && (Object.keys(champData).length > 0 || namesOverdue);
  const root = useCardCapture(drawn, error);

  if (error) {
    return <div className="p-6 text-sm text-lol-text">{error}</div>;
  }

  if (!drawn) return <div className="p-6 text-sm text-lol-text">Drawing...</div>;

  return (
    <div ref={root} className="w-full p-6">
      <GameRecap
        recap={card.recap}
        champData={champData}
        puuids={puuids}
        stat={search.get("stat") ?? undefined}
        heading={<CardHeading card={card} puuids={puuids} />}
      />
    </div>
  );
}

// Whose game this was, when, where and how long it ran — everything the
// scoreboard itself doesn't say, which the app never has to state because the
// answer is always "yours, and you were there". An image outlives both.
function CardHeading({ card, puuids }: { card: GameCardData; puuids: string[] | null }) {
  const { game, participants } = card.recap.detail;
  const self = participants?.find(
    (p) => p.puuid != null && (p.puuid === game.puuid || puuids?.includes(p.puuid)),
  );

  return (
    <div className="flex items-center gap-2.5 px-1">
      <SummonerIcon iconId={card.profileIcon} size={28} />
      <div className="flex flex-1 items-baseline gap-2 text-xs text-lol-text">
        {self?.gameName && (
          <span className="text-sm font-semibold text-lol-gold-light">
            <bdi>{self.gameName}</bdi>
            {self.tagLine && (
              <>
                {" "}
                #<bdi>{self.tagLine}</bdi>
              </>
            )}
          </span>
        )}
        <span>{formatDateTime(game.game_creation)}</span>
        {card.recap.mapName && (
          <>
            <Dot />
            <span>{card.recap.mapName}</span>
          </>
        )}
        <Dot />
        <span>{formatDuration(game.game_duration)}</span>
        <span className="ml-auto text-[10px] uppercase tracking-[0.2em] text-lol-text/50">
          {APP_NAME}
        </span>
      </div>
    </div>
  );
}

function Dot() {
  return <span className="text-lol-text/40">·</span>;
}
