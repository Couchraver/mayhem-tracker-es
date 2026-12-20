// Ranked tiers as a rough read on a player's skill. ARAM has no public rating
// of its own, so Summoner's Rift ranked is the closest thing the client knows.

export const RANK_TIERS = [
  "IRON",
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "EMERALD",
  "DIAMOND",
  "MASTER",
  "GRANDMASTER",
  "CHALLENGER",
] as const;

export type RankTier = (typeof RANK_TIERS)[number];

// Where someone stands in one of the two ranked queues
export interface QueueRank {
  tier: RankTier;
  // I to IV, null from Master up, where there are no divisions
  division: string | null;
  lp: number;
  queue: "solo" | "flex";
}

// The higher of a player's two queues, which is what they are shown and
// averaged by, with the other one kept beside it
export interface PlayerRank {
  // Null when the client answered and the player has no rank
  tier: RankTier | null;
  division: string | null;
  lp: number;
  queue: "solo" | "flex" | null;
  other: QueueRank | null;
  // The rank they ended last season on, for someone unranked in this one
  previousSeason: boolean;
  // When the client gave this answer, which can be long after the game it is
  // drawn beside
  fetchedAt: number;
}

const DIVISIONS = ["IV", "III", "II", "I"];
const MASTER_INDEX = RANK_TIERS.indexOf("MASTER");

export function isRankTier(value: unknown): value is RankTier {
  return RANK_TIERS.includes(value as RankTier);
}

export function isDivision(value: unknown): value is string {
  return DIVISIONS.includes(value as string);
}

// One step per division, then one per tier from Master up, so ranks can be
// averaged: Iron IV is 0, Gold II is 14, Master is 28.
function rankStep(tier: RankTier, division: string | null): number {
  const index = RANK_TIERS.indexOf(tier);
  if (index >= MASTER_INDEX) return MASTER_INDEX * 4 + (index - MASTER_INDEX);
  return index * 4 + Math.max(DIVISIONS.indexOf(division ?? "IV"), 0);
}

// Highest first
export function compareRanks(a: QueueRank, b: QueueRank): number {
  return rankStep(b.tier, b.division) - rankStep(a.tier, a.division) || b.lp - a.lp;
}

export function rankName(tier: RankTier, division: string | null): string {
  const name = tier[0] + tier.slice(1).toLowerCase();
  return division ? `${name} ${division}` : name;
}

export interface AverageRank {
  tier: RankTier;
  division: string | null;
  // How many of the players the average is made of
  ranked: number;
}

// Players without a rank are left out rather than counted as the lowest: no
// rank says they don't play ranked, not that they play badly.
export function averageRank(
  ranks: (Pick<PlayerRank, "tier" | "division"> | null | undefined)[],
): AverageRank | null {
  const steps: number[] = [];
  for (const rank of ranks) if (rank?.tier) steps.push(rankStep(rank.tier, rank.division));
  if (steps.length === 0) return null;

  const step = Math.round(steps.reduce((sum, s) => sum + s, 0) / steps.length);
  const masterStep = MASTER_INDEX * 4;
  return step >= masterStep
    ? { tier: RANK_TIERS[MASTER_INDEX + step - masterStep], division: null, ranked: steps.length }
    : {
        tier: RANK_TIERS[Math.floor(step / 4)],
        division: DIVISIONS[step % 4],
        ranked: steps.length,
      };
}
