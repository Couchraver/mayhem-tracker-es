import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useCallback, useEffect, useRef } from "react";
import { useLcuStatus } from "../hooks/useLcuStatus";
import { useBackfill } from "../hooks/useBackfill";
import { useRecapBadge } from "../hooks/useRecapBadge";
import { useGoBack } from "../hooks/useGoBack";
import type { LcuStatus, UpdateInfo } from "../lib/types";
import { APP_NAME } from "../../shared/app";
import UpdateDialog from "./UpdateDialog";
import WindowControls from "./WindowControls";
import { LOCALE } from "../lib/format";
import { CHAMPION_ROUTE, MATCH_ROUTE, PLAYER_ROUTE } from "../lib/routes";
import { AppIcon, SettingsIcon, RefreshIcon } from "./icons";

const LIVE_ROUTE = "/live";
const SEASON_ROUTE = "/season";

// What gets opened most comes first and sits one click away; the rest waits
// behind its section as a tab.
const SECTIONS: { label: string; tabs: { to: string; label: string }[] }[] = [
  {
    label: "Matches",
    tabs: [
      { to: "/", label: "History" },
      { to: LIVE_ROUTE, label: "Last Game" },
    ],
  },
  {
    label: "Champions",
    tabs: [
      { to: "/champions", label: "Champions" },
      { to: "/augments", label: "Augments" },
    ],
  },
  { label: "Friends", tabs: [{ to: "/friends", label: "Friends" }] },
  {
    label: "My Stats",
    tabs: [
      { to: "/trends", label: "Trends" },
      { to: "/best", label: "Your Best" },
      { to: "/records", label: "Records" },
      { to: SEASON_ROUTE, label: "Season" },
      { to: "/challenges", label: "Challenges" },
      { to: "/global", label: "Totals" },
    ],
  },
];

const FROM_A_MATCH = [PLAYER_ROUTE, MATCH_ROUTE, CHAMPION_ROUTE];

// A detail page keeps its section and tab lit: /friends/someone is Friends, and
// what is opened from a match is still about the matches
function isWithin(pathname: string, to: string): boolean {
  if (to === "/") {
    return pathname === to || FROM_A_MATCH.some((route) => pathname.startsWith(`${route}/`));
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

// The app is often left open for days, so a launch-only check would never
// surface a release cut in the meantime.
const UPDATE_POLL_MS = 6 * 60 * 60 * 1000;

const statusColors: Record<LcuStatus, string> = {
  connected: "bg-lol-win",
  ingame: "bg-sky-400",
  connecting: "bg-amber-500",
  disconnected: "bg-lol-loss",
};

const statusLabels: Record<LcuStatus, string> = {
  connected: "Connected",
  ingame: "In Game",
  connecting: "Connecting...",
  disconnected: "Disconnected",
};

export default function TopBar({ playing }: { playing: boolean }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const inSettings = pathname === "/settings";
  const section = SECTIONS.find((s) => s.tabs.some((tab) => isWithin(pathname, tab.to)));
  const status = useLcuStatus();
  const { running: backfilling, progress, percent } = useBackfill();
  const recapBadge = useRecapBadge();
  const [refreshing, setRefreshing] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);

  // Read inside the poll instead of as an effect dep, so opening the dialog
  // doesn't restart the interval
  const dialogOpenRef = useRef(false);
  useEffect(() => {
    dialogOpenRef.current = showUpdateDialog;
  }, [showUpdateDialog]);

  useEffect(() => {
    const check = () =>
      window.api.checkForUpdate().then((info) => {
        // A failed poll shouldn't clear a badge an earlier check earned
        setUpdate((prev) => (info.error && prev ? prev : info));
      });
    check();
    const timer = setInterval(() => {
      // Skip while the dialog is up: swapping the release out from under an
      // in-progress download would invalidate the URL being installed
      if (!dialogOpenRef.current) check();
    }, UPDATE_POLL_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!lastResult) return;
    const timer = setTimeout(() => setLastResult(null), 10_000);
    return () => clearTimeout(timer);
  }, [lastResult]);

  useEffect(
    () =>
      window.api.onBackfillDone((result) => {
        if ("error" in result) {
          setLastResult(`Import failed: ${result.error}`);
        } else if (result.cancelled) {
          setLastResult(`Import stopped after ${result.added.toLocaleString(LOCALE)} game(s)`);
        } else if (result.added > 0) {
          setLastResult(`Imported ${result.added.toLocaleString(LOCALE)} past game(s)`);
        }
      }),
    [],
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setLastResult(null);
    try {
      const result = await window.api.refreshGames();
      if ("error" in result) {
        setLastResult(`Error: ${result.error}`);
      } else {
        setLastResult(
          result.newGames > 0
            ? `Found ${result.newGames.toLocaleString(LOCALE)} new game(s)`
            : "No new games",
        );
      }
    } catch (err: any) {
      // Strip Electron's IPC wrapper so only the underlying message shows
      const message = String(err?.message ?? err).replace(
        /^Error invoking remote method '[^']+': (Error: )?/,
        "",
      );
      setLastResult(`Error: ${message}`);
    } finally {
      setRefreshing(false);
    }
  }, []);

  // A season that just ended is named on its tab, and marked on the section
  // holding it, until its recap has been opened
  const ended = recapBadge.season;

  return (
    <>
      <header className="shrink-0 border-b border-lol-border/60 bg-lol-card/60">
        <div className="titlebar-drag flex h-13 items-stretch">
          <div className="flex shrink-0 items-center gap-2 pl-5 pr-5">
            <AppIcon className="h-7 w-7 text-lol-gold" />
            <span className="text-base font-bold tracking-[0.01em] text-lol-text-bright">
              {APP_NAME}
            </span>
          </div>

          <nav className="titlebar-no-drag flex items-stretch">
            {SECTIONS.map((s) => {
              const marked = s.tabs.some(
                (tab) =>
                  (playing && tab.to === LIVE_ROUTE) || (ended != null && tab.to === SEASON_ROUTE),
              );
              return (
                <Link
                  key={s.label}
                  to={s.tabs[0].to}
                  aria-current={s === section ? "true" : undefined}
                  className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 text-sm font-semibold transition-colors ${
                    s === section
                      ? "border-lol-gold text-lol-gold"
                      : "border-transparent text-lol-text hover:text-lol-text-bright"
                  }`}
                >
                  {s.label}
                  {marked && s !== section && (
                    <span className="h-1.5 w-1.5 rounded-full bg-spark" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex min-w-0 items-center gap-2.5 pl-4 pr-2">
            {backfilling ? (
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-xs text-lol-text">
                  {progress && progress.total > 0
                    ? `Importing history ${progress.current.toLocaleString(LOCALE)}/${progress.total.toLocaleString(LOCALE)}`
                    : "Importing history..."}
                </span>
                <div className="h-1 w-16 shrink-0 overflow-hidden rounded-full bg-lol-border">
                  <div
                    className="h-full bg-lol-gold transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            ) : (
              lastResult && (
                <span className="truncate text-xs text-lol-text" title={lastResult}>
                  {lastResult}
                </span>
              )
            )}
            {update?.hasUpdate && (
              <button
                onClick={() => setShowUpdateDialog(true)}
                className="titlebar-no-drag shrink-0 cursor-pointer whitespace-nowrap text-xs font-medium text-spark hover:underline"
              >
                v{update.latest} available
              </button>
            )}
            <span
              className="titlebar-no-drag flex shrink-0 items-center gap-2"
              title={statusLabels[status]}
            >
              <span className={`h-2 w-2 rounded-full ${statusColors[status]}`} />
              <span className="hidden text-xs text-lol-text lg:inline">{statusLabels[status]}</span>
            </span>
            {backfilling ? (
              <button
                onClick={() => window.api.cancelBackfill()}
                className="btn small quiet titlebar-no-drag"
              >
                Cancel
              </button>
            ) : (
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="btn small titlebar-no-drag"
              >
                <RefreshIcon className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
                {refreshing ? "Syncing..." : "Sync"}
              </button>
            )}
            <button
              // The same button closes the page it opened
              onClick={() => (inSettings ? goBack() : navigate("/settings"))}
              title={inSettings ? "Back" : "Settings"}
              aria-label={inSettings ? "Back" : "Settings"}
              className={`titlebar-no-drag flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors ${
                inSettings
                  ? "bg-lol-gold/10 text-lol-gold"
                  : "text-lol-text hover:bg-white/5 hover:text-lol-text-bright"
              }`}
            >
              <SettingsIcon className="h-4 w-4" />
            </button>
          </div>
          <WindowControls />
        </div>

        {section && section.tabs.length > 1 && (
          <nav className="flex gap-1 border-t border-lol-border/40 px-4 py-1.5">
            {section.tabs.map((tab) => {
              const live = playing && tab.to === LIVE_ROUTE;
              const badge = tab.to === SEASON_ROUTE ? ended : null;
              return (
                <Link
                  key={tab.to}
                  // Straight to the season that ended, whichever one the page
                  // would otherwise open on
                  to={
                    badge
                      ? { pathname: tab.to, search: `?season=${encodeURIComponent(badge.id)}` }
                      : tab.to
                  }
                  title={badge ? `Your ${badge.name} recap is ready to share` : undefined}
                  onClick={badge ? recapBadge.dismiss : undefined}
                  aria-current={isWithin(pathname, tab.to) ? "page" : undefined}
                  className={`tab ${isWithin(pathname, tab.to) ? "on" : ""}`}
                >
                  {live && (
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lol-loss opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-lol-loss" />
                    </span>
                  )}
                  <span>{live ? "Live" : tab.label}</span>
                  {badge && (
                    <span className="rounded-full border border-lol-gold/40 bg-lol-gold/15 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-lol-gold">
                      {badge.name}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
      {/* Beside the header rather than in it: a blurred header is what anything
          fixed inside it would be placed against */}
      {showUpdateDialog && update && (
        <UpdateDialog update={update} onClose={() => setShowUpdateDialog(false)} />
      )}
    </>
  );
}
