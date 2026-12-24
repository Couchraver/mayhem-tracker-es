import { BrowserWindow, screen } from "electron";
import path from "path";
import { localeArguments } from "./locale";
import { POPUP_ROUTE, POPUP_WIDTH } from "../shared/popup";

// A small window of the app's own in the corner of the screen, rather than a
// Windows notification: those can be switched off, leave after a few seconds
// and look like everyone else's. This one waits for as long as it takes, and
// never takes the keyboard or the mouse from what is being done meanwhile.

// Clear of the edges of the screen, and of the taskbar by staying inside the
// work area
const MARGIN = 14;

let popup: BrowserWindow | null = null;

export function closeResultsPopup(): void {
  if (popup && !popup.isDestroyed()) popup.destroy();
  popup = null;
}

export function openResultsPopup(gameId: number): void {
  closeResultsPopup();
  const window = new BrowserWindow({
    width: POPUP_WIDTH,
    height: 1,
    useContentSize: true,
    // Shown by placeResultsPopup, once there is something in it to show
    show: false,
    frame: false,
    // So the theme's own corners are the window's corners
    transparent: true,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    // It can be clicked but never focused, so a click meant for the client, or
    // a message being typed in it, isn't cut short when this appears
    focusable: false,
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      additionalArguments: localeArguments(),
      // Same posture as the main window: it runs the same renderer
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: false,
      spellcheck: false,
    },
  });
  popup = window;
  window.on("closed", () => {
    if (popup === window) popup = null;
  });

  const hash = `${POPUP_ROUTE}/${gameId}`;
  const loading = process.env.ELECTRON_RENDERER_URL
    ? window.loadURL(`${process.env.ELECTRON_RENDERER_URL}#${hash}`)
    : window.loadFile(path.join(__dirname, "../renderer/index.html"), { hash });
  loading.catch((err) => {
    // Closed before it finished loading, which another game starting does
    if (window.isDestroyed()) return;
    console.log("Results popup failed to load:", err);
    closeResultsPopup();
  });
}

// The page has drawn itself and says how tall it came out. The screen is the
// one being looked at, which is where the pointer is.
export function placeResultsPopup(sender: BrowserWindow | null, height: number): void {
  if (!popup || sender !== popup || popup.isDestroyed()) return;
  const { workArea } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const tall = Math.min(Math.max(Math.ceil(height), 40), 300);
  popup.setBounds({
    x: workArea.x + workArea.width - POPUP_WIDTH - MARGIN,
    y: workArea.y + workArea.height - tall - MARGIN,
    width: POPUP_WIDTH,
    height: tall,
  });
  popup.showInactive();
}
