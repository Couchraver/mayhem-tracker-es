// Colour themes. The colours themselves live in global.css, one block per id;
// this is what the rest of the app needs to know about each: its name, the
// window background to open on, and the swatches the picker draws.

export const THEME_SETTING = "theme";

export const THEMES = [
  {
    id: "violeta",
    label: "Violet and orange",
    dark: "#100d19",
    card: "#1a1528",
    accent: "#b493ff",
    spark: "#ff8a3d",
  },
  {
    id: "cristal",
    label: "Crystal and gold",
    dark: "#010a13",
    card: "#0a1428",
    accent: "#c8aa6e",
    spark: "#0ac8b9",
  },
  {
    id: "hielo",
    label: "Ice and ember",
    dark: "#091216",
    card: "#111f26",
    accent: "#62d6ea",
    spark: "#ff7a45",
  },
  {
    id: "magenta",
    label: "Magenta",
    dark: "#130c13",
    card: "#20141f",
    accent: "#ff6fb5",
    spark: "#ffc247",
  },
  {
    id: "dorado",
    label: "Golden",
    dark: "#0b0e14",
    card: "#141924",
    accent: "#c89b3c",
    spark: "#e5636e",
  },
] as const;

export type Theme = (typeof THEMES)[number];
export type ThemeId = Theme["id"];

export function findTheme(id: string | null | undefined): Theme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}
