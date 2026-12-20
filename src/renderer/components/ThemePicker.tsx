import { useState } from "react";
import { applyTheme } from "../lib/theme";
import { THEMES, THEME_SETTING, findTheme, type ThemeId } from "../../shared/themes";

// Each option drawn in its own colours, so choosing one takes no trying out.
// The change applies on the click.
export default function ThemePicker() {
  const [current, setCurrent] = useState<ThemeId>(
    () => findTheme(document.documentElement.dataset.theme).id,
  );

  const choose = (id: ThemeId) => {
    setCurrent(applyTheme(id));
    void window.api.setSetting(THEME_SETTING, id);
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {THEMES.map((theme) => (
        <button
          key={theme.id}
          onClick={() => choose(theme.id)}
          aria-pressed={theme.id === current}
          className={`cursor-pointer rounded-lg border p-2 text-left transition-colors ${
            theme.id === current
              ? "border-lol-gold bg-lol-gold/10"
              : "border-lol-border/60 hover:border-lol-text/50"
          }`}
        >
          <span
            className="flex h-14 flex-col justify-center gap-1.5 rounded-md px-3"
            style={{ background: theme.dark }}
          >
            <span className="h-2 w-3/4" style={{ background: theme.accent }} />
            <span className="h-2 w-1/2" style={{ background: theme.spark }} />
            <span className="h-2 w-full" style={{ background: theme.card }} />
          </span>
          <span
            className={`mt-2 block text-xs font-medium ${
              theme.id === current ? "text-lol-gold" : "text-lol-text-bright"
            }`}
          >
            {theme.label}
          </span>
        </button>
      ))}
    </div>
  );
}
