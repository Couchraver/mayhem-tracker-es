import { dialog, type BrowserWindow } from "electron";
import fs from "fs";
import path from "path";
import * as db from "./db";
import { getThemesDir } from "./paths";
import {
  BUILTIN_IMAGE_PREFIX,
  CUSTOM_THEME_PREFIX,
  THEME_SETTING,
  ThemeError,
  findTheme,
  parseTheme,
  themeToFile,
  type Theme,
} from "../shared/themes";
import type { ThemeList } from "../shared/api";

// Plenty for a picture that fills a screen, and it is sent to every window the
// app opens
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
// The picture travels inside the file as text, which takes a third more room
const MAX_FILE_BYTES = MAX_IMAGE_BYTES * 1.5;

// Told by the first bytes, since a name can say anything. SVG is left out: it
// is a document rather than a picture, and can carry more than an image.
function imageType(data: Buffer): string | null {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]))) {
    return "image/png";
  }
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

// The picture a file names: one of the app's own, one written into the file, or
// one sitting beside it. Only ever beside it: a path that leads anywhere else
// is cut down to its last part.
function readImage(reference: string, dir: string): string {
  if (reference.startsWith(BUILTIN_IMAGE_PREFIX)) return reference;

  let data: Buffer;
  if (reference.startsWith("data:")) {
    data = Buffer.from(reference.slice(reference.indexOf(",") + 1), "base64");
  } else {
    const file = path.join(dir, path.basename(reference));
    if (!fs.existsSync(file)) {
      throw new ThemeError(`Its image "${path.basename(reference)}" isn't next to the file`);
    }
    if (fs.statSync(file).size > MAX_IMAGE_BYTES) {
      throw new ThemeError("Its image is over 8 MB");
    }
    data = fs.readFileSync(file);
  }
  if (data.length > MAX_IMAGE_BYTES) throw new ThemeError("Its image is over 8 MB");
  const type = imageType(data);
  if (!type) throw new ThemeError("Its image has to be PNG, JPG or WebP");
  return `data:${type};base64,${data.toString("base64")}`;
}

function readThemeFile(file: string, id: string): Theme {
  if (fs.statSync(file).size > MAX_FILE_BYTES) throw new ThemeError("Its image is over 8 MB");
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    throw new ThemeError("It isn't valid JSON: check the commas and quotes");
  }
  const { theme, image } = parseTheme(raw, id);
  if (theme.backdrop && image) theme.backdrop.image = readImage(image, path.dirname(file));
  return theme;
}

const reason = (err: unknown) =>
  err instanceof ThemeError ? err.message : "The file couldn't be read";

export function listThemes(): ThemeList {
  const list: ThemeList = { themes: [], problems: [] };
  const dir = getThemesDir();
  for (const file of fs.readdirSync(dir).sort()) {
    if (!/\.json$/i.test(file)) continue;
    try {
      list.themes.push(readThemeFile(path.join(dir, file), CUSTOM_THEME_PREFIX + file));
    } catch (err) {
      list.problems.push({ file, reason: reason(err) });
    }
  }
  return list;
}

// The theme in use, for what the main process draws before a page has loaded
export function activeTheme(): Theme {
  const id = db.getSetting(THEME_SETTING);
  if (!id?.startsWith(CUSTOM_THEME_PREFIX)) return findTheme(id);
  try {
    const file = path.basename(id.slice(CUSTOM_THEME_PREFIX.length));
    return readThemeFile(path.join(getThemesDir(), file), id);
  } catch {
    return findTheme(null);
  }
}

function fileName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "tema";
}

// Copied in as one self-contained file, picture included, so it keeps working
// when the original is moved and can be passed on as it is
export async function importTheme(
  parent: BrowserWindow | null,
): Promise<{ success: boolean; id?: string; error?: string }> {
  const options = {
    title: "Agregar un tema",
    filters: [{ name: "Tema de Caosímetro", extensions: ["json"] }],
    properties: ["openFile" as const],
  };
  const chosen = parent
    ? await dialog.showOpenDialog(parent, options)
    : await dialog.showOpenDialog(options);
  if (chosen.canceled || !chosen.filePaths[0]) return { success: false };

  try {
    const theme = readThemeFile(chosen.filePaths[0], "");
    const dir = getThemesDir();
    const base = fileName(theme.name);
    let file = `${base}.json`;
    for (let n = 2; fs.existsSync(path.join(dir, file)); n++) file = `${base}-${n}.json`;
    fs.writeFileSync(path.join(dir, file), JSON.stringify(themeToFile(theme), null, 2));
    return { success: true, id: CUSTOM_THEME_PREFIX + file };
  } catch (err) {
    return { success: false, error: reason(err) };
  }
}

export async function exportTheme(
  parent: BrowserWindow | null,
  id: string,
): Promise<{ success: boolean; path?: string; error?: string }> {
  const theme = findTheme(id, listThemes().themes);
  const options = {
    title: "Guardar una copia del tema",
    defaultPath: `${fileName(theme.name)}.json`,
    filters: [{ name: "Tema de Caosímetro", extensions: ["json"] }],
  };
  const chosen = parent
    ? await dialog.showSaveDialog(parent, options)
    : await dialog.showSaveDialog(options);
  if (chosen.canceled || !chosen.filePath) return { success: false };
  try {
    fs.writeFileSync(chosen.filePath, JSON.stringify(themeToFile(theme), null, 2));
    return { success: true, path: chosen.filePath };
  } catch {
    return { success: false, error: "The file couldn't be written" };
  }
}
