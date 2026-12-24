import { screen, type BrowserWindow } from "electron";
import { MAYHEM_QUEUE_IDS } from "../shared/queues";
import { FOLLOW_GAMES_SETTING } from "../shared/follow";
import * as db from "./db";
import { sendToRenderer } from "./ipc";
import { getLiveGameRef, onLcuStatusChange } from "./lcu";
import { closeResultsPopup, openResultsPopup } from "./results-popup";

// Says a game's results are in once it has ended, in a small window that can be
// opened when it suits. The app's own window never comes forward by itself:
// that used to land on top of the client just as it asked who to honor.

// The game is stored within seconds of ending. Past this the results are late
// enough that the player has moved on, and saying so would only be noise.
const RESULT_WAIT_MS = 90_000;
const CHECK_MS = 1_000;

let win: BrowserWindow | null = null;
let played = false;
// Bumped to abandon a wait already running, when another game starts or the
// app closes its database
let turn = 0;

// Whether the app is already in front of the player: the window in use, or open
// on a screen other than the one being looked at. A window merely open on the
// same screen doesn't count, as the client is most likely covering it.
function inSight(window: BrowserWindow): boolean {
  if (window.isFocused()) return true;
  if (!window.isVisible() || window.isMinimized()) return false;
  const watched = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  return screen.getDisplayMatching(window.getBounds()).id !== watched.id;
}

async function announceResults(gameId: number) {
  const mine = ++turn;
  const deadline = Date.now() + RESULT_WAIT_MS;
  while (Date.now() < deadline) {
    if (mine !== turn || !win || win.isDestroyed()) return;
    if (db.gameExists(gameId)) {
      if (db.getSetting(FOLLOW_GAMES_SETTING) === "false") return;
      if (inSight(win)) sendToRenderer(win, "live:results");
      // A remake has no results worth a look
      else if (!db.getMatchDetail(gameId)?.game.is_remake) openResultsPopup(gameId);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, CHECK_MS));
  }
}

// The popup was clicked: the window comes up on the results, for real this time
export function openResults(): void {
  closeResultsPopup();
  if (!win || win.isDestroyed()) return;
  sendToRenderer(win, "live:results");
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

export function startResultsTracking(window: BrowserWindow) {
  win = window;
  // Opened some other way, so there is nothing left to announce
  window.on("focus", closeResultsPopup);
  onLcuStatusChange((status) => {
    if (status === "ingame") {
      played = true;
      turn++;
      closeResultsPopup();
      return;
    }
    if (status !== "connected" || !played) return;
    played = false;
    const game = getLiveGameRef();
    if (game && MAYHEM_QUEUE_IDS.includes(game.queueId)) void announceResults(game.gameId);
  });
}

export function stopResultsTracking() {
  turn++;
  closeResultsPopup();
  win = null;
}
