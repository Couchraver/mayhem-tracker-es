// A theme is data and nothing else: colours, the shape of a few things, and an
// optional picture behind the app. The built-in ones are declared here and
// people's own are read from files, but past this module both are the same
// Theme, so whatever one can do the other can too.
//
// Because a file can come from anywhere, nothing in it is ever used as it
// stands: colours have to be hex, shapes have to be one of the names below, and
// the rest is dropped. A downloaded theme can look bad, but not do harm.

export const THEME_SETTING = "theme";
// Ids of themes read from files start with this, followed by the file name
export const CUSTOM_THEME_PREFIX = "custom:";
// Stands in for the picture that ships with the app
export const BUILTIN_IMAGE_PREFIX = "builtin:";

export interface ThemeColors {
  background: string;
  card: string;
  cardHover: string;
  border: string;
  accent: string;
  accentLight: string;
  spark: string;
  text: string;
  textBright: string;
  win: string;
  loss: string;
  ally: string;
  enemy: string;
  damage: string;
  taken: string;
  heal: string;
  glow: string;
}

export type Corners = "rounded" | "square" | "cut";
export type ButtonShape = "rounded" | "square" | "cut" | "pill" | "arrow";
export type ButtonFill = "soft" | "solid";
export type BarStyle = "simple" | "crystal";

export interface Theme {
  id: string;
  name: string;
  author: string | null;
  colors: ThemeColors;
  corners: Corners;
  buttons: ButtonShape;
  buttonFill: ButtonFill;
  bars: BarStyle;
  // The soft patches of colour in the corners of the panels
  panelGlow: boolean;
  // Below 1 the cards let the picture through
  cardOpacity: number;
  backdrop: {
    // A data: URL, or a built-in picture's name after BUILTIN_IMAGE_PREFIX
    image: string;
    // 0 shows the picture as it is, 1 covers it with the background colour
    dim: number;
    // In pixels
    blur: number;
  } | null;
}

// ---- Built in ----

const STAT_COLORS = { damage: "#f87171", taken: "#38bdf8", heal: "#34d399" };
const RESULT_COLORS = { win: "#3ecf8e", loss: "#e5636e", ally: "#5aa9e6", enemy: "#e5636e" };
const PLAIN = {
  author: null,
  corners: "rounded",
  buttons: "rounded",
  buttonFill: "soft",
  bars: "simple",
  panelGlow: true,
  cardOpacity: 1,
  backdrop: null,
} as const;

export const BUILTIN_THEMES: Theme[] = [
  {
    ...PLAIN,
    id: "violeta",
    name: "Violeta y naranja",
    colors: {
      ...RESULT_COLORS,
      ...STAT_COLORS,
      background: "#100d19",
      card: "#1a1528",
      cardHover: "#221b35",
      border: "#2f2745",
      accent: "#b493ff",
      accentLight: "#ebe2ff",
      spark: "#ff8a3d",
      text: "#a29bb8",
      textBright: "#eceaf2",
      glow: "#211838",
    },
  },
  {
    ...PLAIN,
    id: "luna",
    name: "Luna sobre el puente",
    colors: {
      background: "#080818",
      card: "#0e0f26",
      cardHover: "#1e2046",
      border: "#e08a5a",
      accent: "#ffb27a",
      accentLight: "#ffe9c9",
      spark: "#ff6f91",
      text: "#c9c4dc",
      textBright: "#fff6ec",
      win: "#58d6a6",
      loss: "#ff6f7d",
      ally: "#5aa9e6",
      enemy: "#ff6f7d",
      damage: "#c2554c",
      taken: "#2b87a8",
      heal: "#4f9a72",
      glow: "#080818",
    },
    corners: "cut",
    buttons: "arrow",
    buttonFill: "solid",
    panelGlow: false,
    cardOpacity: 0.72,
    backdrop: { image: `${BUILTIN_IMAGE_PREFIX}luna`, dim: 0.6, blur: 0 },
  },
  {
    // After the game client: neutral near-black surfaces, gold to frame and
    // order them, and blue kept for details. The surfaces stay out of the way
    // so the colours that mean something are the ones that stand out.
    ...PLAIN,
    id: "cristal",
    name: "Cristal y oro",
    colors: {
      background: "#010a13",
      card: "#0f151a",
      cardHover: "#1e2328",
      border: "#5f4a22",
      accent: "#c8aa6e",
      accentLight: "#f0e6d2",
      spark: "#0ac8b9",
      text: "#a09b8c",
      textBright: "#f0e6d2",
      // The client's own colour for "Victory" in its match history
      win: "#0acbe6",
      // And for "Defeat", read off a compressed capture, so near rather than exact
      loss: "#d63a54",
      ally: "#1d94ad",
      enemy: "#b8434f",
      damage: "#c2554c",
      taken: "#2b87a8",
      heal: "#4f9a72",
      glow: "#0c1a22",
    },
    corners: "square",
    buttons: "square",
    bars: "crystal",
    panelGlow: false,
  },
  {
    ...PLAIN,
    id: "hielo",
    name: "Hielo y brasa",
    colors: {
      ...RESULT_COLORS,
      ...STAT_COLORS,
      background: "#091216",
      card: "#111f26",
      cardHover: "#182a33",
      border: "#24404b",
      accent: "#62d6ea",
      accentLight: "#d9f6fb",
      spark: "#ff7a45",
      text: "#8fa8b2",
      textBright: "#e8f2f5",
      glow: "#103039",
    },
  },
  {
    ...PLAIN,
    id: "magenta",
    name: "Magenta",
    colors: {
      ...RESULT_COLORS,
      ...STAT_COLORS,
      background: "#130c13",
      card: "#20141f",
      cardHover: "#2a1b29",
      border: "#3c2639",
      accent: "#ff6fb5",
      accentLight: "#ffe0f0",
      spark: "#ffc247",
      text: "#b39bad",
      textBright: "#f4eaf1",
      glow: "#2f1530",
    },
  },
  {
    ...PLAIN,
    id: "dorado",
    name: "Dorado",
    colors: {
      ...RESULT_COLORS,
      ...STAT_COLORS,
      background: "#0b0e14",
      card: "#141924",
      cardHover: "#1b2130",
      border: "#242c3d",
      accent: "#c89b3c",
      accentLight: "#f0e6d2",
      spark: "#e5636e",
      text: "#94a0b8",
      textBright: "#e8ecf4",
      glow: "#151c2c",
    },
  },
];

export function findTheme(id: string | null | undefined, custom: Theme[] = []): Theme {
  return [...BUILTIN_THEMES, ...custom].find((theme) => theme.id === id) ?? BUILTIN_THEMES[0];
}

// ---- Files ----
//
// The file is written by people, in Spanish like the app: these are its words
// for what the code calls something else.

const COLOR_WORDS: Record<keyof ThemeColors, string> = {
  background: "fondo",
  card: "tarjeta",
  cardHover: "tarjetaActiva",
  border: "borde",
  accent: "acento",
  accentLight: "acentoClaro",
  spark: "detalle",
  text: "texto",
  textBright: "textoFuerte",
  win: "victoria",
  loss: "derrota",
  ally: "aliados",
  enemy: "rivales",
  damage: "daño",
  taken: "recibido",
  heal: "curación",
  glow: "brillo",
};
// The others are worked out from these when a file leaves them out
const REQUIRED_COLORS = ["background", "card", "accent", "text"] as const;

const CORNER_WORDS: Record<Corners, string> = {
  rounded: "redondas",
  square: "rectas",
  cut: "cortadas",
};
const BUTTON_WORDS: Record<ButtonShape, string> = {
  rounded: "redondos",
  square: "rectos",
  cut: "cortados",
  pill: "pastilla",
  arrow: "flecha",
};
const FILL_WORDS: Record<ButtonFill, string> = { soft: "suave", solid: "lleno" };
const BAR_WORDS: Record<BarStyle, string> = { simple: "simples", crystal: "cristal" };

// Accents and capitals don't have to match, so "curacion" and "Daño" both work
function plain(word: unknown): string {
  return String(word ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function field(source: any, word: string): unknown {
  if (source == null || typeof source !== "object") return undefined;
  const wanted = plain(word);
  const key = Object.keys(source).find((k) => plain(k) === wanted);
  return key == null ? undefined : source[key];
}

function pick<T extends string>(words: Record<T, string>, value: unknown, fallback: T): T {
  const wanted = plain(value);
  const found = (Object.keys(words) as T[]).find((key) => plain(words[key]) === wanted);
  return found ?? fallback;
}

function hexColor(value: unknown): string | null {
  const m = typeof value === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${hex.toLowerCase()}`;
}

function between(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(Math.max(n, min), max);
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// `amount` of the way from one colour to another
export function mixColors(from: string, to: string, amount: number): string {
  const [a, b] = [channels(from), channels(to)];
  return `#${a
    .map((c, i) =>
      Math.round(c + (b[i] - c) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

// What reads on top of a solid patch of this colour
export function textOn(color: string): string {
  const [r, g, b] = channels(color);
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? "#14101f" : "#ffffff";
}

export class ThemeError extends Error {}

/**
 * Reads a theme file's contents. `image` is whatever the file names as its
 * picture, still to be turned into one by the caller, who knows which folder
 * the file came from. Throws a ThemeError worth showing for a file that can't
 * be used.
 */
export function parseTheme(raw: unknown, id: string): { theme: Theme; image: string | null } {
  const source = field(raw, "colores");
  if (source == null || typeof source !== "object") throw new ThemeError("It isn't a theme file");

  const given: Partial<ThemeColors> = {};
  for (const key of Object.keys(COLOR_WORDS) as (keyof ThemeColors)[]) {
    const value = field(source, COLOR_WORDS[key]);
    if (value === undefined) continue;
    const color = hexColor(value);
    if (!color) throw new ThemeError(`The color "${COLOR_WORDS[key]}" has to look like #1a2b3c`);
    given[key] = color;
  }
  for (const key of REQUIRED_COLORS) {
    if (!given[key]) throw new ThemeError(`It is missing the color "${COLOR_WORDS[key]}"`);
  }
  const { background, card, accent, text } = given as ThemeColors;

  const shapes = field(raw, "formas");
  const picture = field(raw, "imagen");
  const file = field(picture, "archivo");
  const image = typeof file === "string" && file.trim() ? file.trim() : null;
  const name = field(raw, "nombre");
  const author = field(raw, "autor");

  return {
    image,
    theme: {
      id,
      name: (typeof name === "string" && name.trim().slice(0, 40)) || "Sin nombre",
      author: (typeof author === "string" && author.trim().slice(0, 40)) || null,
      colors: {
        ...RESULT_COLORS,
        ...STAT_COLORS,
        cardHover: mixColors(card, "#ffffff", 0.06),
        border: mixColors(card, text, 0.2),
        accentLight: mixColors(accent, "#ffffff", 0.7),
        spark: accent,
        textBright: mixColors(text, "#ffffff", 0.75),
        glow: mixColors(background, accent, 0.12),
        ...given,
        background,
        card,
        accent,
        text,
      },
      corners: pick(CORNER_WORDS, field(shapes, "esquinas"), "rounded"),
      buttons: pick(BUTTON_WORDS, field(shapes, "botones"), "rounded"),
      buttonFill: pick(FILL_WORDS, field(shapes, "relleno"), "soft"),
      bars: pick(BAR_WORDS, field(shapes, "barras"), "simple"),
      panelGlow: field(shapes, "brillos") !== false,
      // Any clearer and the text on the cards stops being readable
      cardOpacity: between(field(raw, "opacidad"), 0.35, 1, image ? 0.75 : 1),
      backdrop: image
        ? {
            image: "",
            dim: between(field(picture, "oscurecer"), 0, 1, 0.5),
            blur: between(field(picture, "desenfocar"), 0, 30, 0),
          }
        : null,
    },
  };
}

// The reverse, for handing someone a theme to use or to start their own from
export function themeToFile(theme: Theme): object {
  return {
    nombre: theme.name,
    ...(theme.author ? { autor: theme.author } : {}),
    colores: Object.fromEntries(
      (Object.keys(COLOR_WORDS) as (keyof ThemeColors)[]).map((key) => [
        COLOR_WORDS[key],
        theme.colors[key],
      ]),
    ),
    formas: {
      esquinas: CORNER_WORDS[theme.corners],
      botones: BUTTON_WORDS[theme.buttons],
      relleno: FILL_WORDS[theme.buttonFill],
      barras: BAR_WORDS[theme.bars],
      brillos: theme.panelGlow,
    },
    opacidad: theme.cardOpacity,
    ...(theme.backdrop
      ? {
          imagen: {
            archivo: theme.backdrop.image,
            oscurecer: theme.backdrop.dim,
            desenfocar: theme.backdrop.blur,
          },
        }
      : {}),
  };
}
