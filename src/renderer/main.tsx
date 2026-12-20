import "./i18n/runtime";
import { createRoot } from "react-dom/client";
import App from "./App";
import { initViewState } from "./lib/viewState";
import { applyTheme, loadTheme } from "./lib/theme";
import { THEME_SETTING } from "../shared/themes";
import "./global.css";

const root = createRoot(document.getElementById("root")!);

// Pages read their remembered filters as they mount, so whether to remember at
// all has to be settled before the first render. The theme too, or the window
// would open in one set of colours and switch to another.
const setting = (key: string) => window.api.getSetting(key).catch(() => null);
void Promise.all([setting("remember_filters"), setting(THEME_SETTING).then(loadTheme)]).then(
  ([remember, theme]) => {
    applyTheme(theme);
    initViewState(remember === "true");
    root.render(<App />);
  },
);
