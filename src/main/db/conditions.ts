import type { ConditionRow, PlayConditions } from "../../shared/api";
import { db } from "./connection";
import { applyQueueFilter } from "./filters";
import { getGameCompanions } from "./teammates";

// Under what conditions we win: who with, what time, on what kind of champion,
// how far into a sitting. Every row is our own games split one way, so each
// group of rows adds up to the same games.

// A longer gap than this between games is a new sitting
const SITTING_BREAK_MS = 45 * 60_000;
// Fewer duo games than this with someone and they go under "someone else"
const MIN_DUO_GAMES = 10;

interface GameRow {
  game_id: number;
  game_creation: number;
  game_duration: number;
  win: number;
  score: number | null;
  deaths: number;
  champion_id: number;
}

function hourBand(ms: number): string {
  const hour = new Date(ms).getHours();
  if (hour < 6) return "Late night (0 to 6)";
  if (hour < 12) return "Morning (6 to 12)";
  if (hour < 19) return "Afternoon (12 to 19)";
  return "Evening (19 to 24)";
}

function tally(rows: GameRow[], label: (row: GameRow) => string | null): ConditionRow[] {
  const groups = new Map<string, GameRow[]>();
  for (const row of rows) {
    const key = label(row);
    if (key == null) continue;
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return [...groups].map(([key, games]) => {
    const scored = games.filter((g) => g.score != null);
    return {
      label: key,
      games: games.length,
      wins: games.filter((g) => g.win).length,
      avgScore: scored.length
        ? scored.reduce((s, g) => s + (g.score ?? 0), 0) / scored.length
        : null,
    };
  });
}

export function getPlayConditions(classes: Record<number, string>, queue?: number): PlayConditions {
  const where = ["g.is_remake = 0"];
  const params: any[] = [];
  applyQueueFilter(where, params, queue);
  const rows = db
    .prepare(`
      SELECT g.game_id, g.game_creation, g.game_duration, ps.win, ps.score, ps.deaths,
             ps.champion_id
      FROM games g
      JOIN player_stats ps ON ps.game_id = g.game_id
      WHERE ${where.join(" AND ")}
      ORDER BY g.game_creation
    `)
    .all(...params) as GameRow[];

  // Which game of its sitting each one was, and how the one before it went
  const place = new Map<number, { index: number; previousWin: boolean | null }>();
  let previous: GameRow | null = null;
  let index = 0;
  for (const row of rows) {
    const newSitting =
      !previous ||
      row.game_creation - (previous.game_creation + previous.game_duration * 1000) >
        SITTING_BREAK_MS;
    index = newSitting ? 1 : index + 1;
    place.set(row.game_id, { index, previousWin: newSitting ? null : !!previous!.win });
    previous = row;
  }

  const companions = getGameCompanions();
  const duoGames = new Map<string, number>();
  for (const friends of companions.values()) {
    if (friends.length === 1) duoGames.set(friends[0], (duoGames.get(friends[0]) ?? 0) + 1);
  }
  const company = (row: GameRow) => {
    const friends = companions.get(row.game_id) ?? [];
    if (friends.length === 0) return "Alone";
    if (friends.length > 1) return "Group of 3 or more";
    return (duoGames.get(friends[0]) ?? 0) >= MIN_DUO_GAMES
      ? `Duo with ${friends[0]}`
      : "Duo with someone else";
  };

  const atPlace = (row: GameRow) => place.get(row.game_id)!;
  const total = rows.length;
  const wins = rows.filter((r) => r.win).length;

  return {
    games: total,
    winRate: total ? wins / total : 0,
    groups: [
      { title: "Company", rows: tally(rows, company) },
      { title: "Time of day", rows: tally(rows, (r) => hourBand(r.game_creation)) },
      { title: "Kind of champion", rows: tally(rows, (r) => classes[r.champion_id] ?? null) },
      {
        title: "Sitting and streak",
        rows: [
          ...tally(rows, (r) =>
            atPlace(r).index <= 2
              ? "1st or 2nd game"
              : atPlace(r).index >= 8
                ? "8th or later"
                : null,
          ),
          ...tally(rows, (r) => {
            const { previousWin } = atPlace(r);
            return previousWin == null ? null : previousWin ? "After a win" : "After a loss";
          }),
        ],
      },
    ],
  };
}
