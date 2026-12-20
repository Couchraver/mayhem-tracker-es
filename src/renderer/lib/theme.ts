import {
  BUILTIN_IMAGE_PREFIX,
  CUSTOM_THEME_PREFIX,
  findTheme,
  textOn,
  type Theme,
  type ThemeColors,
} from "../../shared/themes";
import luna from "../assets/luna.svg";

const BUILTIN_IMAGES: Record<string, string> = { luna };

// Which of the page's variables each colour is. global.css explains the names.
const COLOR_VARIABLES: Record<keyof ThemeColors, string> = {
  background: "--color-lol-dark",
  card: "--color-lol-panel",
  cardHover: "--panel-hover",
  border: "--color-lol-border",
  accent: "--color-lol-gold",
  accentLight: "--color-lol-gold-light",
  spark: "--color-spark",
  text: "--color-lol-text",
  textBright: "--color-lol-text-bright",
  win: "--color-lol-win",
  loss: "--color-lol-loss",
  ally: "--color-ally",
  enemy: "--color-enemy",
  damage: "--stat-damage",
  taken: "--stat-taken",
  heal: "--stat-heal",
  glow: "--page-glow",
};

export function themeImage(theme: Theme): string | null {
  const image = theme.backdrop?.image;
  if (!image) return null;
  return image.startsWith(BUILTIN_IMAGE_PREFIX)
    ? (BUILTIN_IMAGES[image.slice(BUILTIN_IMAGE_PREFIX.length)] ?? null)
    : image;
}

// Every colour and shape in global.css hangs off these, so setting them redraws
// the whole page at once
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  const set = (name: string, value: string) => root.style.setProperty(name, value);

  for (const key of Object.keys(COLOR_VARIABLES) as (keyof ThemeColors)[]) {
    set(COLOR_VARIABLES[key], theme.colors[key]);
  }
  set("--on-accent", textOn(theme.colors.accent));
  set("--card-opacity", `${theme.cardOpacity * 100}%`);

  const image = themeImage(theme);
  set("--backdrop", image ? `url("${new URL(image, document.baseURI).href}")` : "none");
  set("--backdrop-blur", `${theme.backdrop?.blur ?? 0}px`);
  // Darker towards the bottom, where the lists are
  const dim = theme.backdrop?.dim ?? 0;
  set("--backdrop-dim-top", `${dim * 75}%`);
  set("--backdrop-dim-bottom", `${Math.min(dim * 120, 100)}%`);

  root.dataset.theme = theme.id;
  root.dataset.corners = theme.corners;
  root.dataset.buttons = theme.buttons;
  root.dataset.fill = theme.buttonFill;
  root.dataset.bars = theme.bars;
  root.dataset.glow = theme.panelGlow ? "on" : "off";
  root.dataset.backdrop = image ? "on" : "off";
}

// The theme a stored id stands for, reading the theme files only when it is one
// of those. A file that has since gone falls back on the default.
export async function loadTheme(id: string | null): Promise<Theme> {
  if (!id?.startsWith(CUSTOM_THEME_PREFIX)) return findTheme(id);
  const { themes } = await window.api.getThemes();
  return findTheme(id, themes);
}
