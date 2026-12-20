import { findTheme, type ThemeId } from "../../shared/themes";

// global.css keys every colour off this attribute, so setting it recolours the
// whole page at once
export function applyTheme(id: string | null): ThemeId {
  const theme = findTheme(id);
  document.documentElement.dataset.theme = theme.id;
  return theme.id;
}
