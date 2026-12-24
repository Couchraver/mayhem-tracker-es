import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { LiveGameSnapshot } from "../lib/types";
import { MAYHEM_QUEUE_IDS } from "../../shared/queues";
import { FOLLOW_GAMES_SETTING } from "../../shared/follow";

/**
 * Whether a match is loading or being played, for the whole app rather than the
 * live page alone.
 *
 * It also moves the app along with the match: to the live page when one starts
 * loading, once per match so leaving the page sticks, and back to it for the
 * results. The window itself is never raised from here: it only comes up when
 * the results popup is clicked, which is the main process's business.
 */
export function useGameFollow(): boolean {
  const navigate = useNavigate();
  const [playing, setPlaying] = useState(false);
  const followed = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const apply = (snapshot: LiveGameSnapshot) => {
      if (!active) return;
      const on = snapshot.inGame || snapshot.starting;
      setPlaying(on);
      const { gameId, queueId } = snapshot;
      if (!on || gameId == null || gameId === followed.current) return;
      if (queueId == null || !MAYHEM_QUEUE_IDS.includes(queueId)) return;
      followed.current = gameId;
      void window.api.getSetting(FOLLOW_GAMES_SETTING).then((follow) => {
        if (active && follow !== "false") navigate("/live");
      });
    };
    const pull = () => void window.api.getLiveGame().then(apply);

    pull();
    const unsubs = [
      window.api.onLiveGame(apply),
      window.api.onStatusChanged(pull),
      window.api.onShowResults(() => navigate("/live")),
    ];
    return () => {
      active = false;
      unsubs.forEach((unsub) => unsub());
    };
  }, [navigate]);

  return playing;
}
