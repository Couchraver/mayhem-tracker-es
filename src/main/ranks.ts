import type { BrowserWindow } from "electron";
import * as db from "./db";
import { sendToRenderer } from "./ipc";
import { getStatus, lcuJson, onLcuStatusChange } from "./lcu";
import {
  compareRanks,
  isDivision,
  isRankTier,
  type PlayerRank,
  type QueueRank,
} from "../shared/rank";

// The client answers for any player, but only with where they stand today. So
// ranks are looked up once per player and kept: on the loading screen for the
// game being played, and in the background for the ones already stored.

// One request at a time with a pause between, so a first run over thousands of
// players stays in the background of whatever the client is doing
const REQUEST_GAP_MS = 400;
const BATCH_SIZE = 40;
const CHECK_INTERVAL_MS = 60_000;
// Several failures in a row are the client or Riot's service refusing, not the
// players themselves, so the run stops and tries again later
const MAX_FAILURES = 3;
const FAILURE_PAUSE_MS = 5 * 60_000;

const LIVE_FRESH_MS = 86_400_000;
const LIVE_CONCURRENCY = 5;

let win: BrowserWindow | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let stopped = true;
let running = false;
let pausedUntil = 0;
// Players the client had no answer for, left alone for the rest of the session
const unanswered = new Set<string>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The higher of solo queue and flex this season, or of what last season ended
// on for someone unranked in both
function shapeRank(raw: any): PlayerRank | null {
  if (!raw?.queueMap) return null;
  const solo = raw.queueMap.RANKED_SOLO_5x5;
  const flex = raw.queueMap.RANKED_FLEX_SR;
  const shape = (
    queue: "solo" | "flex",
    tier: unknown,
    division: unknown,
    lp: unknown,
  ): QueueRank[] =>
    isRankTier(tier)
      ? [
          {
            tier,
            division: isDivision(division) && !isTopTier(tier) ? division : null,
            lp: Number(lp) || 0,
            queue,
          },
        ]
      : [];

  let ranks = [
    ...shape("solo", solo?.tier, solo?.division, solo?.leaguePoints),
    ...shape("flex", flex?.tier, flex?.division, flex?.leaguePoints),
  ];
  const previousSeason = ranks.length === 0;
  if (previousSeason) {
    ranks = [
      ...shape("solo", solo?.previousSeasonEndTier, solo?.previousSeasonEndDivision, 0),
      ...shape("flex", flex?.previousSeasonEndTier, flex?.previousSeasonEndDivision, 0),
    ];
  }
  ranks.sort(compareRanks);

  const [best, other] = ranks;
  return {
    tier: best?.tier ?? null,
    division: best?.division ?? null,
    lp: best?.lp ?? 0,
    queue: best?.queue ?? null,
    other: other ?? null,
    previousSeason: previousSeason && best != null,
    fetchedAt: Date.now(),
  };
}

// The client reports division I for the tiers that have none
function isTopTier(tier: string): boolean {
  return tier === "MASTER" || tier === "GRANDMASTER" || tier === "CHALLENGER";
}

async function fetchRank(puuid: string): Promise<boolean> {
  const rank = shapeRank(await lcuJson(`/lol-ranked/v1/ranked-stats/${encodeURIComponent(puuid)}`));
  // The app can have closed its database while the client was answering
  if (!rank || stopped) return false;
  db.savePlayerRank(puuid, rank);
  return true;
}

async function fillMissingRanks(): Promise<void> {
  if (running || Date.now() < pausedUntil) return;
  running = true;
  let failures: string[] = [];
  try {
    // Only between matches: "ingame" pauses it and the next tick resumes
    while (!stopped && getStatus() === "connected") {
      const batch = db
        .getPlayersNeedingRank(BATCH_SIZE + unanswered.size)
        .filter((puuid) => !unanswered.has(puuid))
        .slice(0, BATCH_SIZE);
      if (batch.length === 0) return;

      for (const puuid of batch) {
        if (stopped || getStatus() !== "connected") return;
        if (await fetchRank(puuid)) {
          failures = [];
        } else {
          failures.push(puuid);
          unanswered.add(puuid);
          if (failures.length >= MAX_FAILURES) {
            for (const failed of failures) unanswered.delete(failed);
            pausedUntil = Date.now() + FAILURE_PAUSE_MS;
            console.log("Rank lookups are failing; pausing them for a few minutes");
            return;
          }
        }
        await sleep(REQUEST_GAP_MS);
      }
      sendToRenderer(win, "ranks:updated");
    }
  } catch (err) {
    console.log("Rank lookup failed:", err);
  } finally {
    running = false;
  }
}

// The ten players of the match being played, asked for as soon as the loading
// screen names them. The live poll calls this every few seconds, so one pass
// runs at a time and only for players it hasn't covered.
let liveRunning = false;
const liveAsked = new Set<string>();

export function requestLiveRanks(puuids: string[]): void {
  if (liveRunning || stopped) return;
  const wanted = db
    .ranksCheckedBefore(puuids, Date.now() - LIVE_FRESH_MS)
    .filter((puuid) => !liveAsked.has(puuid));
  if (wanted.length === 0) return;

  liveRunning = true;
  void (async () => {
    try {
      for (let i = 0; i < wanted.length; i += LIVE_CONCURRENCY) {
        const group = wanted.slice(i, i + LIVE_CONCURRENCY);
        for (const puuid of group) liveAsked.add(puuid);
        await Promise.all(group.map(fetchRank));
      }
    } catch (err) {
      console.log("Live rank lookup failed:", err);
    } finally {
      liveRunning = false;
    }
  })();
}

// One player's rank, for a page about them. Waits for the answer when the one
// on file is missing or over a day old and there is a client to ask.
export async function refreshRank(puuid: string): Promise<void> {
  if (stopped || (getStatus() !== "connected" && getStatus() !== "ingame")) return;
  if (db.ranksCheckedBefore([puuid], Date.now() - LIVE_FRESH_MS).length === 0) return;
  await fetchRank(puuid);
}

export function startRankTracking(window: BrowserWindow) {
  win = window;
  stopped = false;
  onLcuStatusChange((status) => {
    if (status !== "connected") return;
    // A finished match: the next one may ask again for the same players
    liveAsked.clear();
    void fillMissingRanks();
  });
  timer = setInterval(() => void fillMissingRanks(), CHECK_INTERVAL_MS);
}

export function stopRankTracking() {
  stopped = true;
  if (timer) clearInterval(timer);
  timer = null;
  win = null;
}
