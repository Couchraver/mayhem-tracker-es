import type { FinalStats, PeakRecord } from "../../shared/api";
import {
  LIVE_STATS,
  finalValue,
  peakValue,
  type RawStats,
  type StoredStats,
} from "../../shared/live-stats";
import { db } from "./connection";
import { matchRef, type CareerRow } from "./records";

interface LiveStatsRow {
  game_id: number;
  game_time: number;
  final: string;
  high: string;
  low: string;
}

// With fewer games than this to compare against, everything would be a record
const MIN_GAMES_FOR_RECORD = 5;

function parse(row: LiveStatsRow): StoredStats {
  return {
    final: JSON.parse(row.final),
    high: JSON.parse(row.high),
    low: JSON.parse(row.low),
  };
}

function storedRow(gameId: number): LiveStatsRow | undefined {
  return db.prepare("SELECT * FROM live_stats WHERE game_id = ?").get(gameId) as
    | LiveStatsRow
    | undefined;
}

/**
 * One reading of our champion's stats from the running game. The last one of a
 * game stands as how it ended, and the extremes are carried along, since plenty
 * of effects peak before the end.
 */
export function saveLiveStats(gameId: number, gameTime: number, reading: unknown): void {
  const final: RawStats = {};
  for (const [field, value] of Object.entries(reading ?? {})) {
    if (typeof value === "number" && Number.isFinite(value)) final[field] = value;
  }
  // Before the champion exists every field reads zero
  if (!(final.maxHealth > 0)) return;

  const row = storedRow(gameId);
  const high: RawStats = row ? JSON.parse(row.high) : {};
  const low: RawStats = row ? JSON.parse(row.low) : {};
  for (const [field, value] of Object.entries(final)) {
    high[field] = Math.max(high[field] ?? value, value);
    if (value > 0) low[field] = Math.min(low[field] ?? value, value);
  }
  db.prepare(
    "INSERT OR REPLACE INTO live_stats (game_id, game_time, final, high, low) VALUES (?, ?, ?, ?, ?)",
  ).run(gameId, gameTime, JSON.stringify(final), JSON.stringify(high), JSON.stringify(low));
}

// A game's row as a backup carries it, and back. Unlike everything else about a
// game, this can't be asked for again.
export function exportLiveStats(gameId: number): Omit<LiveStatsRow, "game_id"> | null {
  const row = storedRow(gameId);
  return row ? { game_time: row.game_time, final: row.final, high: row.high, low: row.low } : null;
}

export function importLiveStats(gameId: number, saved: any): void {
  if (![saved?.final, saved?.high, saved?.low].every((s) => typeof s === "string")) return;
  db.prepare(
    "INSERT OR IGNORE INTO live_stats (game_id, game_time, final, high, low) VALUES (?, ?, ?, ?, ?)",
  ).run(gameId, Number(saved.game_time) || 0, saved.final, saved.high, saved.low);
}

function storedFor(rows: CareerRow[]): { row: CareerRow; stats: StoredStats }[] {
  const saved = new Map(
    (db.prepare("SELECT * FROM live_stats").all() as LiveStatsRow[]).map((s) => [s.game_id, s]),
  );
  return rows.flatMap((row) => {
    const stats = saved.get(row.game_id);
    return stats ? [{ row, stats: parse(stats) }] : [];
  });
}

// How our champion ended a game, or null for one played without the app open
export function getFinalStats(gameId: number, career: CareerRow[]): FinalStats | null {
  const row = storedRow(gameId);
  if (!row) return null;

  const stats = parse(row);
  const counted = storedFor(career);
  const others = counted.filter((g) => g.row.game_id !== gameId);
  // A remake is in no career, so it sets no records
  const ranked = others.length < counted.length && counted.length >= MIN_GAMES_FOR_RECORD;

  return {
    gameTime: row.game_time,
    stats: LIVE_STATS.map((def) => {
      const peak = peakValue(def, stats);
      return {
        key: def.key,
        value: finalValue(def, stats),
        peak,
        record: ranked && peak > 0 && others.every((g) => peakValue(def, g.stats) < peak),
      };
    }).filter((s, i) => LIVE_STATS[i].always || s.peak > 0),
  };
}

// The highest each stat has ever been. The earliest game keeps a tie, as every
// other record does.
export function getPeaks(career: CareerRow[]): PeakRecord[] {
  const games = storedFor(career);
  return LIVE_STATS.flatMap((def) => {
    let best: PeakRecord | null = null;
    for (const { row, stats } of games) {
      const value = peakValue(def, stats);
      if (value > (best?.value ?? 0)) best = { key: def.key, value, match: matchRef(row) };
    }
    return best ? [best] : [];
  });
}
