import type { LiveStatKey } from "../../shared/live-stats";
import texticons from "../texticons.json";
import { formatDecimal, formatPercent } from "./format";

const int = (v: number) => formatDecimal(Math.round(v), 0);
const percent = (v: number) => formatPercent(v, 0);

// Riot's own glyph for each stat, in the colour that glyph is drawn in: they are
// read by colour in the middle of a game, so they have to match it here. There
// is no glyph for lethality, which the game shows as armor penetration.
export const STAT_STYLE: Record<
  LiveStatKey,
  { label: string; icon: string; color: string; format: (value: number) => string }
> = {
  attackDamage: {
    label: "Attack damage",
    icon: texticons.scalead,
    color: "#ec8d34",
    format: int,
  },
  abilityPower: {
    label: "Ability power",
    icon: texticons.scaleap,
    color: "#786cff",
    format: int,
  },
  armorPen: {
    label: "Armor penetration",
    icon: texticons.scaleapen,
    color: "#f75d52",
    format: percent,
  },
  lethality: { label: "Lethality", icon: texticons.scaleapen, color: "#f75d52", format: int },
  magicPen: {
    label: "Magic penetration",
    icon: texticons.scalempen,
    color: "#cd69fd",
    format: percent,
  },
  magicPenFlat: {
    label: "Flat magic penetration",
    icon: texticons.scalempen,
    color: "#cd69fd",
    format: int,
  },
  critChance: {
    label: "Critical chance",
    icon: texticons.scalecrit,
    color: "#e9341b",
    format: percent,
  },
  attackSpeed: {
    label: "Attack speed",
    icon: texticons.scaleas,
    color: "#ffe78c",
    format: (v) => formatDecimal(v, 2),
  },
  haste: { label: "Ability haste", icon: texticons.scaleah, color: "#f0e6d2", format: int },
  lifeSteal: { label: "Life steal", icon: texticons.scalels, color: "#d52042", format: percent },
  omnivamp: { label: "Omnivamp", icon: texticons.scalesv, color: "#d52042", format: percent },
  health: { label: "Maximum health", icon: texticons.scalehealth, color: "#21995c", format: int },
  armor: { label: "Armor", icon: texticons.scalearmor, color: "#efba59", format: int },
  magicResist: { label: "Magic resist", icon: texticons.scalemr, color: "#52dfff", format: int },
  moveSpeed: { label: "Move speed", icon: texticons.scalems, color: "#f0e6d2", format: int },
};
