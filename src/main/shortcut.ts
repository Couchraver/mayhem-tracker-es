import { app, shell } from "electron";
import fs from "fs";
import path from "path";
import { APP_NAME } from "../shared/app";

// Windows groups taskbar entries and attributes notifications by this id, and
// only substitutes a pinned shortcut for the running exe when the shortcut
// carries the same one — so the app and the shortcut below must agree.
export const APP_USER_MODEL_ID = "com.mayhem-tracker.app";

// Versions before the app was renamed wrote their shortcut under the package
// name. Left alone it would stay in the Start Menu as a second, stale entry.
function removeFormerShortcut(link: string) {
  try {
    if (shell.readShortcutLink(link).appUserModelId === APP_USER_MODEL_ID) fs.rmSync(link);
  } catch {
    // Not there, which is the usual case
  }
}

// The portable build runs from a temp copy that its launcher extracts on start
// and deletes on exit, so pinning the running window would pin a path that no
// longer exists by the time it is clicked. Windows resolves a pin against the
// Start Menu shortcut carrying the same AppUserModelID when there is one, so
// keeping this shortcut current is what makes the pin point at the real exe.
export function ensureStartMenuShortcut() {
  const exe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (process.platform !== "win32" || !exe) return;

  const programs = path.join(
    app.getPath("appData"),
    "Microsoft",
    "Windows",
    "Start Menu",
    "Programs",
  );
  const link = path.join(programs, `${APP_NAME}.lnk`);
  removeFormerShortcut(path.join(programs, `${app.getName()}.lnk`));

  try {
    const existing = shell.readShortcutLink(link);
    if (existing.target === exe && existing.appUserModelId === APP_USER_MODEL_ID) return;
  } catch {
    // No shortcut yet, or it is unreadable — either way it gets written below.
  }

  try {
    shell.writeShortcutLink(link, "create", {
      target: exe,
      cwd: path.dirname(exe),
      description: APP_NAME,
      appUserModelId: APP_USER_MODEL_ID,
    });
  } catch (err) {
    // A missing shortcut only costs pinning, so it is never worth failing startup.
    console.error("Failed to write Start Menu shortcut:", err);
  }
}
