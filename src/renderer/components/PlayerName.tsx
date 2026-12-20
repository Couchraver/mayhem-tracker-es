import { Link } from "react-router-dom";
import { MIN_PROFILE_GAMES } from "../lib/types";
import { PLAYER_ROUTE } from "../lib/routes";
import RiotId from "./RiotId";

// A player's name, opening their profile when we've met them often enough to
// have one. The count beside it is what tells those names apart at a glance.
export default function PlayerName({
  name,
  puuid,
  met,
}: {
  name: string;
  puuid: string | null;
  // Games we've shared, on either side. Zero for our own accounts.
  met: number | undefined;
}) {
  if (!puuid || !met || met < MIN_PROFILE_GAMES) return <RiotId id={name} />;

  return (
    <Link
      to={`${PLAYER_ROUTE}/${encodeURIComponent(puuid)}`}
      className="group/name cursor-pointer"
      title={`${met} games with or against you. Click to see their profile`}
    >
      <span className="underline decoration-dotted decoration-1 underline-offset-2 group-hover/name:text-lol-gold group-hover/name:decoration-solid">
        <RiotId id={name} />
      </span>
      <span
        data-no-translate
        className="ml-1 rounded bg-lol-gold/15 px-1 text-[10px] font-semibold tabular-nums text-lol-gold"
      >
        ×{met}
      </span>
    </Link>
  );
}
