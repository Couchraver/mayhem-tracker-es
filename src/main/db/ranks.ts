import { averageRank, RANK_TIERS, type PlayerRank, type RankTier } from "../../shared/rank";
import type { EnemyRankTrends } from "../../shared/api";
import { applyQueueFilter } from "./filters";
import { db } from "./connection";

type RankRow = {
  puuid: string;
  tier: RankTier | null;
  division: string | null;
  lp: number;
  queue: "solo" | "flex" | null;
  previous_season: number;
  fetched_at: number;
  other_tier: RankTier | null;
  other_division: string | null;
  other_lp: number | null;
  other_queue: "solo" | "flex" | null;
};

// An unranked answer never replaces a rank already on file: after a season
// reset everyone reads as unranked, and the older rank still says more.
export function savePlayerRank(puuid: string, rank: PlayerRank): void {
  db.prepare(`
    INSERT INTO player_ranks (puuid, tier, division, lp, queue, previous_season, fetched_at,
                              checked_at, other_tier, other_division, other_lp, other_queue)
    VALUES (@puuid, @tier, @division, @lp, @queue, @previous, @at, @at,
            @otherTier, @otherDivision, @otherLp, @otherQueue)
    ON CONFLICT(puuid) DO UPDATE SET
      tier = excluded.tier, division = excluded.division, lp = excluded.lp,
      queue = excluded.queue, previous_season = excluded.previous_season,
      fetched_at = excluded.fetched_at,
      other_tier = excluded.other_tier, other_division = excluded.other_division,
      other_lp = excluded.other_lp, other_queue = excluded.other_queue
    WHERE excluded.tier IS NOT NULL OR player_ranks.tier IS NULL
  `).run({
    puuid,
    tier: rank.tier,
    division: rank.division,
    lp: rank.lp,
    queue: rank.queue,
    previous: rank.previousSeason ? 1 : 0,
    at: rank.fetchedAt,
    otherTier: rank.other?.tier ?? null,
    otherDivision: rank.other?.division ?? null,
    otherLp: rank.other?.lp ?? null,
    otherQueue: rank.other?.queue ?? null,
  });
  db.prepare("UPDATE player_ranks SET checked_at = ? WHERE puuid = ?").run(rank.fetchedAt, puuid);
}

export function getPlayerRanks(puuids: string[]): Map<string, PlayerRank> {
  if (puuids.length === 0) return new Map();
  const rows = db
    .prepare(`SELECT * FROM player_ranks WHERE puuid IN (${puuids.map(() => "?").join(", ")})`)
    .all(...puuids) as RankRow[];
  return new Map(
    rows.map((r) => [
      r.puuid,
      {
        tier: r.tier,
        division: r.division,
        lp: r.lp,
        queue: r.queue,
        previousSeason: r.previous_season === 1,
        fetchedAt: r.fetched_at,
        other:
          r.other_tier && r.other_queue
            ? {
                tier: r.other_tier,
                division: r.other_division,
                lp: r.other_lp ?? 0,
                queue: r.other_queue,
              }
            : null,
      },
    ]),
  );
}

// The players among these whose rank hasn't been asked for since the given time
export function ranksCheckedBefore(puuids: string[], since: number): string[] {
  const fresh = db.prepare("SELECT 1 FROM player_ranks WHERE puuid = ? AND checked_at >= ?");
  return puuids.filter((puuid) => !fresh.get(puuid, since));
}

// Bots carry an all-zero puuid
const REAL_PLAYER_SQL =
  "mp.puuid IS NOT NULL AND mp.puuid != '' AND mp.puuid NOT LIKE '00000000-%'";

// How far behind a player's newest game their rank may be before it is asked
// for again
const RANK_STALE_MS = 7 * 86_400_000;

// Players with no rank on file, or one older than the last game we shared.
// Newest games first, since those are the ones being looked at.
export function getPlayersNeedingRank(limit: number): string[] {
  const rows = db
    .prepare(`
      SELECT mp.puuid
      FROM match_participants mp
      JOIN games g ON g.game_id = mp.game_id
      LEFT JOIN player_ranks r ON r.puuid = mp.puuid
      WHERE ${REAL_PLAYER_SQL}
        AND (r.puuid IS NULL OR r.checked_at < g.game_creation - ${RANK_STALE_MS})
      GROUP BY mp.puuid
      ORDER BY MAX(g.game_creation) DESC
      LIMIT ?
    `)
    .all(limit) as { puuid: string }[];
  return rows.map((r) => r.puuid);
}

// Below this many ranked enemies the average is one or two people, not a team
export const MIN_RANKED_ENEMIES = 3;

export function getEnemyRankTrends(queue?: number): EnemyRankTrends {
  const where = ["g.is_remake = 0"];
  const params: any[] = [];
  applyQueueFilter(where, params, queue);

  const rows = db
    .prepare(`
      SELECT g.game_id, ps.win, r.tier, r.division
      FROM games g
      JOIN player_stats ps ON ps.game_id = g.game_id
      JOIN match_participants me ON me.game_id = g.game_id AND me.puuid = g.puuid
      JOIN match_participants foe ON foe.game_id = g.game_id AND foe.team_id != me.team_id
      JOIN player_ranks r ON r.puuid = foe.puuid AND r.tier IS NOT NULL
      WHERE ${where.join(" AND ")}
    `)
    .all(...params) as {
    game_id: number;
    win: number;
    tier: RankTier;
    division: string | null;
  }[];

  const games = new Map<number, { win: number; ranks: typeof rows }>();
  for (const row of rows) {
    const game = games.get(row.game_id);
    if (game) game.ranks.push(row);
    else games.set(row.game_id, { win: row.win, ranks: [row] });
  }

  const tiers = new Map<RankTier, { games: number; wins: number }>();
  for (const game of games.values()) {
    const average = averageRank(game.ranks);
    if (!average || average.ranked < MIN_RANKED_ENEMIES) continue;
    const total = tiers.get(average.tier) ?? { games: 0, wins: 0 };
    total.games++;
    total.wins += game.win;
    tiers.set(average.tier, total);
  }

  const players = db
    .prepare(`
      SELECT COUNT(*) as total, COUNT(r.puuid) as checked
      FROM (SELECT DISTINCT mp.puuid FROM match_participants mp WHERE ${REAL_PLAYER_SQL}) p
      LEFT JOIN player_ranks r ON r.puuid = p.puuid
    `)
    .get() as { total: number; checked: number };

  return {
    tiers: RANK_TIERS.flatMap((tier) => {
      const total = tiers.get(tier);
      return total ? [{ tier, ...total }] : [];
    }),
    playersChecked: players.checked,
    playersTotal: players.total,
  };
}
