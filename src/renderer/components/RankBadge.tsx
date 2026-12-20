import type { PlayerRank } from "../lib/types";
import { averageRank, rankName, type RankTier } from "../../shared/rank";
import { LOCALE } from "../lib/format";
import HoverCard from "./HoverCard";

// The tiers' own colours, lifted where the originals are too dark for the panel
export const RANK_COLORS: Record<RankTier, string> = {
  IRON: "#a8a29e",
  BRONZE: "#d08c60",
  SILVER: "#b6c4d0",
  GOLD: "#e6b94d",
  PLATINUM: "#4fc1b9",
  EMERALD: "#34d27b",
  DIAMOND: "#8fa8ff",
  MASTER: "#c77dff",
  GRANDMASTER: "#ff6b6b",
  CHALLENGER: "#7fe3ff",
};

function formatDay(at: number): string {
  return new Date(at).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// One player's ranked tier, the higher of their two queues. The card behind it dates the answer, because the
// rank is today's and the game it sits beside can be months old.
export function RankBadge({
  rank,
  className = "",
}: {
  rank: PlayerRank | null | undefined;
  className?: string;
}) {
  if (!rank) return null;

  const details = rank.tier ? (
    <>
      {[rank, rank.other].map(
        (queue) =>
          queue?.tier && (
            <div key={queue.queue} className="flex justify-between gap-3">
              <span>{queue.queue === "flex" ? "Ranked Flex" : "Ranked Solo/Duo"}</span>
              <span className="whitespace-nowrap font-semibold">
                <span style={{ color: RANK_COLORS[queue.tier] }}>
                  {rankName(queue.tier, queue.division)}
                </span>
                {!rank.previousSeason && (
                  <span className="text-lol-text-bright"> · {queue.lp} LP</span>
                )}
              </span>
            </div>
          ),
      )}
      {rank.previousSeason && <div>Where they ended last season</div>}
    </>
  ) : (
    <div className="text-lol-text-bright">No rank in Solo/Duo or Flex</div>
  );

  return (
    <HoverCard
      width={270}
      content={
        <>
          {details}
          <div className="text-[11px] text-lol-text/70">
            Looked up on {formatDay(rank.fetchedAt)}
          </div>
        </>
      }
    >
      <span
        className={`cursor-help font-semibold ${rank.tier ? "" : "text-lol-text/60"} ${className}`}
        style={rank.tier ? { color: RANK_COLORS[rank.tier] } : undefined}
      >
        {rank.tier ? rankName(rank.tier, rank.division) : "Unranked"}
      </span>
    </HoverCard>
  );
}

// A team's average rank for its header bar, over the players that have one
export function TeamRank({ ranks }: { ranks: (PlayerRank | null | undefined)[] }) {
  const average = averageRank(ranks);
  if (!average) return null;

  return (
    <HoverCard
      width={260}
      content={
        <>
          <div className="font-semibold text-lol-text-bright">Average rank of the team</div>
          <div>
            {average.ranked} of {ranks.length} players have a rank. The rest are left out of the
            average.
          </div>
          <div className="text-[11px] text-lol-text/70">
            Each player's higher rank between Solo/Duo and Flex, as a rough guide to skill: ARAM has
            no public rank.
          </div>
        </>
      }
    >
      <div className="flex cursor-help items-baseline gap-1.5 whitespace-nowrap">
        <span className="text-[9px] uppercase tracking-wider text-lol-text">Avg rank</span>
        <span className="text-[11px] font-medium" style={{ color: RANK_COLORS[average.tier] }}>
          {rankName(average.tier, average.division)}
        </span>
      </div>
    </HoverCard>
  );
}
