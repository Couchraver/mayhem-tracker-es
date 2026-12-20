import type { TimeSpent } from "../../shared/api";
import { applyQueueFilter } from "./filters";
import { db } from "./connection";

// How long playing takes, as opposed to how long the games run: each game is
// charged with the stretch leading up to it too, which covers the last game's
// results, the queue, champion select and loading. That stretch is measured
// from the end of the game before, whatever mode or account it was on.

// A longer gap is someone who got up from the computer, not a long queue
const BREAK_SECONDS = 15 * 60;
// Charged to the first game of a sitting, which has nothing before it to
// measure from. The middle value of the measured stretches.
const FIRST_GAME_SECONDS = 3 * 60;

interface TimeFilter {
  championId?: number;
  patch?: string;
  queue?: number;
  account?: string;
  from?: number | null;
  to?: number | null;
}

// Remakes count here and nowhere else: they don't say how well someone plays,
// but they do take up their time.
export function getTimeSpent(filter: TimeFilter = {}): TimeSpent {
  const where: string[] = [];
  const params: any[] = [];
  const add = (sql: string, value: unknown) => {
    if (value == null || value === "") return;
    where.push(sql);
    params.push(value);
  };
  add("ps.champion_id = ?", filter.championId);
  add("g.game_version = ?", filter.patch);
  add("g.puuid = ?", filter.account);
  add("g.game_creation >= ?", filter.from);
  add("g.game_creation < ?", filter.to);
  applyQueueFilter(where, params, filter.queue);

  // The gaps are measured over every game before any filter applies, so a
  // filtered view doesn't read the games it leaves out as a break
  const row = db
    .prepare(`
      WITH gaps AS (
        SELECT game_id,
               (game_creation - LAG(game_creation + game_duration * 1000)
                 OVER (ORDER BY game_creation)) / 1000 AS gap
        FROM games
      )
      SELECT SUM(g.game_duration) AS playing,
             SUM(CASE WHEN gaps.gap IS NULL OR gaps.gap > ${BREAK_SECONDS} THEN ${FIRST_GAME_SECONDS}
                      ELSE MAX(gaps.gap, 0) END) AS between_games
      FROM games g
      JOIN gaps ON gaps.game_id = g.game_id
      JOIN player_stats ps ON ps.game_id = g.game_id
      ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
    `)
    .get(...params) as { playing: number | null; between_games: number | null };

  return { playing: row.playing ?? 0, between: Math.round(row.between_games ?? 0) };
}
