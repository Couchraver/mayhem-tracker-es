import { useCallback, useEffect, useState } from "react";
import { applyTheme, themeImage } from "../lib/theme";
import type { ThemeList } from "../lib/types";
import { BUILTIN_THEMES, THEME_SETTING, findTheme, type Theme } from "../../shared/themes";

const NO_THEMES: ThemeList = { themes: [], problems: [] };

export default function ThemePicker() {
  const [current, setCurrent] = useState(() => document.documentElement.dataset.theme);
  const [custom, setCustom] = useState<ThemeList>(NO_THEMES);
  const [message, setMessage] = useState<string | null>(null);

  // Read again whenever the window comes back, so a file edited or dropped in
  // the folder meanwhile shows up, and the one in use redraws with its changes
  const refresh = useCallback(async () => {
    const list = await window.api.getThemes();
    setCustom(list);
    const inUse = list.themes.find((t) => t.id === document.documentElement.dataset.theme);
    if (inUse) applyTheme(inUse);
    return list;
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(first);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  const choose = useCallback((theme: Theme) => {
    applyTheme(theme);
    setCurrent(theme.id);
    void window.api.setSetting(THEME_SETTING, theme.id);
  }, []);

  const add = async () => {
    setMessage(null);
    const result = await window.api.importTheme();
    if (result.error) setMessage(result.error);
    if (!result.id) return;
    const { themes } = await refresh();
    choose(findTheme(result.id, themes));
  };

  const save = async () => {
    setMessage(null);
    const result = await window.api.exportTheme(current ?? "");
    if (result.error) setMessage(result.error);
    else if (result.path) setMessage(`Saved to ${result.path}`);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[...BUILTIN_THEMES, ...custom.themes].map((theme) => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            selected={theme.id === current}
            onChoose={() => choose(theme)}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={add} className="btn" title="Add a theme file someone shared with you">
          Add theme
        </button>
        <button
          onClick={save}
          className="btn quiet"
          title="Save the theme in use as a file, to share it or to make your own from it"
        >
          Save a copy
        </button>
        <button
          onClick={() => window.api.openThemesFolder()}
          className="btn quiet"
          title="Where added themes are kept. Deleting a file there removes its theme"
        >
          Open folder
        </button>
      </div>

      {message && <p className="text-xs text-lol-text">{message}</p>}
      {custom.problems.map(({ file, reason }) => (
        <p key={file} className="text-xs text-lol-loss">
          <span data-no-translate>{file}: </span>
          <span>{reason}</span>
        </p>
      ))}
    </div>
  );
}

// Each option drawn in its own colours and picture, so choosing one takes no
// trying out
function ThemeCard({
  theme,
  selected,
  onChoose,
}: {
  theme: Theme;
  selected: boolean;
  onChoose: () => void;
}) {
  const image = themeImage(theme);
  const { colors } = theme;

  return (
    <button
      onClick={onChoose}
      aria-pressed={selected}
      className={`min-w-0 cursor-pointer rounded-lg border p-2 text-left transition-colors ${
        selected
          ? "border-lol-gold bg-lol-gold/10"
          : "border-lol-border/60 hover:border-lol-text/50"
      }`}
    >
      <span
        className="flex h-16 flex-col justify-center gap-1.5 bg-cover bg-center px-3"
        style={{
          backgroundColor: colors.background,
          backgroundImage: image ? `url("${image}")` : undefined,
        }}
      >
        <span className="h-2 w-3/4" style={{ background: colors.accent }} />
        <span className="h-2 w-1/2" style={{ background: colors.spark }} />
        <span className="h-2 w-full" style={{ background: colors.cardHover }} />
      </span>
      <span
        data-no-translate
        className={`mt-2 block truncate text-xs font-medium ${
          selected ? "text-lol-gold" : "text-lol-text-bright"
        }`}
      >
        {theme.name}
      </span>
      {theme.author && (
        <span data-no-translate className="block truncate text-[11px] text-lol-text">
          {theme.author}
        </span>
      )}
    </button>
  );
}
