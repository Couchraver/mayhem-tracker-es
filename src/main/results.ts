import type { BrowserWindow } from "electron";
import { MAYHEM_QUEUE_IDS } from "../shared/queues";
import { FOLLOW_GAMES_SETTING } from "../shared/follow";
import * as db from "./db";
import { sendToRenderer } from "./ipc";
import { getLiveGameRef, onLcuStatusChange } from "./lcu";

// Brings the window up with the results once a game has ended. Only then: a
// window coming forward while the game runs would pull the player out of it.

// The game is stored within seconds of ending. Past this the results are late
// enough that the player has moved on, and interrupting would be worse.
const RESULT_WAIT_MS = 90_000;
const CHECK_MS = 1_000;

let win: BrowserWindow | null = null;
let played = false;
// Bumped to abandon a wait already running, when another game starts or the
// app closes its database
let turn = 0;

function bringToFront(window: BrowserWindow) {
  if (window.isMinimized()) window.restore();
  window.show();
  // Windows refuses focus to a program in the background, but not a place above
  // the other windows. Topmost for a moment puts it there without it staying
  // pinned over everything afterwards.
  window.setAlwaysOnTop(true);
  window.moveTop();
  window.focus();
  setTimeout(() => {
    if (!window.isDestroyed()) window.setAlwaysOnTop(false);
  }, 400);
  if (!window.isFocused()) window.flashFrame(true);
}

async function showResults(gameId: number) {
  const mine = ++turn;
  const deadline = Date.now() + RESULT_WAIT_MS;
  while (Date.now() < deadline) {
    if (mine !== turn || !win || win.isDestroyed()) return;
    if (db.gameExists(gameId)) {
      if (db.getSetting(FOLLOW_GAMES_SETTING) === "false") return;
      sendToRenderer(win, "live:results");
      bringToFront(win);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, CHECK_MS));
  }
}

export function startResultsTracking(window: BrowserWindow) {
  win = window;
  onLcuStatusChange((status) => {
    if (status === "ingame") {
      played = true;
      turn++;
      return;
    }
    if (status !== "connected" || !played) return;
    played = false;
    const game = getLiveGameRef();
    if (game && MAYHEM_QUEUE_IDS.includes(game.queueId)) void showResults(game.gameId);
  });
}

export function stopResultsTracking() {
  turn++;
  win = null;
}
