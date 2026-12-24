// The stats our own champion had in a game, which only the running game knows:
// nothing Riot keeps afterwards has them. They are stored exactly as the game
// reports them and read here, so a field can be shown, or read differently,
// for games that are already over.
export type RawStats = Record<string, number>;

export interface StoredStats {
  // The last reading before the game ended, and each field's extremes over it
  final: RawStats;
  high: RawStats;
  low: RawStats;
}

export type LiveStatKey =
  | "attackDamage"
  | "abilityPower"
  | "armorPen"
  | "lethality"
  | "magicPen"
  | "magicPenFlat"
  | "critChance"
  | "attackSpeed"
  | "haste"
  | "lifeSteal"
  | "omnivamp"
  | "health"
  | "armor"
  | "magicResist"
  | "moveSpeed";

interface StatDef {
  key: LiveStatKey;
  field: string;
  // The game gives percent penetration as the share of the resistance that is
  // left, so 0.4 is 60% and the best mark is the lowest one
  remaining?: boolean;
  // Every champion has some; the rest are only worth a line once they are built
  always?: boolean;
}

export const LIVE_STATS: StatDef[] = [
  { key: "attackDamage", field: "attackDamage", always: true },
  { key: "abilityPower", field: "abilityPower" },
  { key: "armorPen", field: "armorPenetrationPercent", remaining: true },
  { key: "lethality", field: "physicalLethality" },
  { key: "magicPen", field: "magicPenetrationPercent", remaining: true },
  { key: "magicPenFlat", field: "magicPenetrationFlat" },
  { key: "critChance", field: "critChance" },
  { key: "attackSpeed", field: "attackSpeed", always: true },
  { key: "haste", field: "abilityHaste", always: true },
  { key: "lifeSteal", field: "lifeSteal" },
  { key: "omnivamp", field: "omnivamp" },
  { key: "health", field: "maxHealth", always: true },
  { key: "armor", field: "armor", always: true },
  { key: "magicResist", field: "magicResist", always: true },
  { key: "moveSpeed", field: "moveSpeed", always: true },
];

function read(def: StatDef, raw: RawStats): number {
  const value = raw[def.field];
  if (!Number.isFinite(value)) return 0;
  const shown = def.remaining ? (value > 0 ? 1 - value : 0) : value;
  // Floats off a game engine: 0.4 arrives as 0.4000000059604645
  return Math.round(shown * 1000) / 1000;
}

export function finalValue(def: StatDef, stats: StoredStats): number {
  return read(def, stats.final);
}

export function peakValue(def: StatDef, stats: StoredStats): number {
  return Math.max(read(def, def.remaining ? stats.low : stats.high), finalValue(def, stats));
}
