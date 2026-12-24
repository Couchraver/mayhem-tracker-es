import { useMemo } from "react";
import type { ChampionData, MatchParticipantRecord, ParsedParticipant } from "../lib/types";
import { parseParticipants } from "../lib/participants";
import { getChampionName } from "../hooks/useChampions";
import { LOCALE, formatCompact } from "../lib/format";
import { ordinal } from "../../shared/text";
import ChampionIcon from "./ChampionIcon";
import PlayerName from "./PlayerName";

interface CompareStat {
  key: string;
  label: string;
  // What the number counts, for the stats whose name doesn't say
  hint?: string;
  value: (p: ParsedParticipant) => number | null | undefined;
  format: (value: number) => string;
}

const STATS: CompareStat[] = [
  {
    key: "damage",
    label: "Damage",
    hint: "Damage dealt to champions",
    value: (p) => p.totalDamageDealtToChampions,
    format: formatCompact,
  },
  { key: "heal", label: "Healing", value: (p) => p.totalHeal, format: formatCompact },
  {
    key: "taken",
    label: "Taken",
    hint: "Damage that got through to their health",
    value: (p) => p.totalDamageTaken,
    format: formatCompact,
  },
  {
    key: "mitigated",
    label: "Mitigated",
    hint: "Damage that armor, magic resistance and other reductions kept off them",
    value: (p) => p.mitigated,
    format: formatCompact,
  },
  {
    key: "cc",
    label: "Crowd control",
    hint: "Time they kept enemies stunned, rooted, slowed or otherwise held",
    value: (p) => p.ccTime,
    format: (value) => `${value} s`,
  },
];

// All ten players of one game ranked by one stat at a time, which is the view
// the client buries under its advanced details.
export default function StatCompare({
  participants,
  champData,
  puuids,
  selected = STATS[0].key,
  onSelect,
}: {
  participants: MatchParticipantRecord[];
  champData: ChampionData;
  puuids: string[] | null;
  // Held by the page, so an image of it can show the same stat
  selected?: string;
  onSelect?: (key: string) => void;
}) {
  const players = useMemo(() => parseParticipants(participants, puuids), [participants, puuids]);
  const stats = STATS.filter((stat) => players.some((p) => stat.value(p) != null));
  const stat = stats.find((s) => s.key === selected) ?? stats[0];
  if (!stat) return null;

  const rows = players
    .map((player) => ({ player, value: stat.value(player) ?? 0 }))
    .sort((a, b) => b.value - a.value);
  const max = rows[0].value || 1;
  const self = rows.findIndex((row) => row.player.isSelf);
  const ourTeam = rows[self]?.player.teamId ?? 100;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1">
        {stats.map((s) => (
          <button
            key={s.key}
            onClick={() => onSelect?.(s.key)}
            title={s.hint}
            className={`tab ${s === stat ? "on" : ""}`}
          >
            {s.label}
          </button>
        ))}
        {self >= 0 && (
          <span className="ml-auto text-sm font-semibold text-lol-gold">
            {`${ordinal(self + 1, LOCALE)} of ${rows.length}`}
          </span>
        )}
      </div>

      {rows.map(({ player, value }) => (
        <div
          key={player.participantId}
          className={`grid grid-cols-[24px_minmax(150px,230px)_minmax(0,1fr)_64px] items-center gap-3 rounded-md px-2 py-1 text-[13px] ${
            player.isSelf ? "bg-lol-gold/10 font-semibold text-lol-gold" : "text-lol-text-bright"
          }`}
        >
          <ChampionIcon championId={player.championId} size={24} />
          <span className="truncate">
            {getChampionName(champData, player.championId)}
            <span className="ml-2 text-[11px] font-normal text-lol-text">
              <PlayerName name={player.summonerName} puuid={player.puuid} met={player.met} />
            </span>
          </span>
          <div className="stat-track h-[18px]">
            <div
              className="stat-fill"
              style={{
                width: `${(value / max) * 100}%`,
                ["--bar" as string]: player.isSelf
                  ? "var(--color-self)"
                  : player.teamId === ourTeam
                    ? "var(--color-ally)"
                    : "var(--color-enemy)",
              }}
            />
          </div>
          <span className="text-right tabular-nums">{stat.format(value)}</span>
        </div>
      ))}

      <div className="mt-2 flex gap-4 px-2 text-[11px] text-lol-text">
        {self >= 0 && (
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 bg-self" />
            <span>You</span>
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 bg-ally" />
          <span>Your team</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 bg-enemy" />
          <span>Enemies</span>
        </span>
      </div>
    </div>
  );
}
