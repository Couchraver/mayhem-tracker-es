import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useIpc } from "../hooks/useIpc";
import { useChampionData } from "../hooks/useChampions";
import type { GameRecap as GameRecapData } from "../lib/types";
import BackButton from "../components/BackButton";
import GameRecap from "../components/GameRecap";
import { ExportImageButton, ExportImageMessage, useImageExport } from "../components/ExportImage";

// The recap a game gets when it ends, for any game on record
export default function MatchCard() {
  const { gameId } = useParams<{ gameId: string }>();
  const id = Number(gameId);
  const champData = useChampionData();
  const exporting = useImageExport();
  const { data: recap, loading } = useIpc<GameRecapData | null>(
    () => window.api.getGameRecap(id),
    [id],
  );
  const [puuids, setPuuids] = useState<string[] | null>(null);

  useEffect(() => {
    window.api.getAllSummonerPuuids().then(setPuuids);
  }, []);

  const [stat, setStat] = useState<string>();
  const card = { kind: "game", gameId: id, stat } as const;
  const heading = (
    <div className="flex items-center gap-2">
      <BackButton />
      {recap && (
        <div className="ml-auto flex items-center gap-2">
          <ExportImageButton action="copy" card={card} exporting={exporting} />
          <ExportImageButton action="save" card={card} exporting={exporting} />
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl">
      {recap ? (
        <GameRecap
          recap={recap}
          champData={champData}
          puuids={puuids}
          stat={stat}
          onStat={setStat}
          heading={heading}
        />
      ) : (
        <div className="space-y-4">
          {heading}
          <div className="rounded-xl border border-lol-border/60 bg-lol-card p-8 text-center text-sm text-lol-text">
            {loading ? "Loading..." : "That game isn't in the database"}
          </div>
        </div>
      )}
      <ExportImageMessage message={exporting.message} />
    </div>
  );
}
