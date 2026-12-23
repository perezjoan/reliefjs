import fs from "fs";
import path from "path";

/**
 * One app can hold several worlds. They are listed in `public/worlds.json`:
 *
 *   [{ "id", "title", "description", "image", "folder" }]
 *
 * `folder` is inside public/ and holds the world's own `data/` ("" = public/
 * itself). Without the file the app has one world, in public/.
 */
export interface WorldEntry {
  id: string;
  title: string;
  description: string;
  image: string;
  folder: string;
}

export class UnknownWorldError extends Error {
  constructor(id: string) {
    super(`There is no world "${id}" in worlds.json.`);
    this.name = "UnknownWorldError";
  }
}

const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const FOLDER = /^[a-z0-9_-]+(\/[a-z0-9_-]+)*$/i;

function toEntry(raw: any): WorldEntry | null {
  const id = raw?.id;
  const folder = raw?.folder ?? "";

  if (typeof id !== "string" || !ID.test(id)) return null;
  // Plain folder names only: no "..", no drive, no leading slash.
  if (typeof folder !== "string" || (folder !== "" && !FOLDER.test(folder))) return null;

  const text = (value: unknown) => (typeof value === "string" ? value : "");
  return { id, title: text(raw.title) || id, description: text(raw.description), image: text(raw.image), folder };
}

/** The worlds of this app. Empty when there is no worlds.json. */
export function readWorlds(publicDir: string): WorldEntry[] {
  const file = path.join(publicDir, "worlds.json");
  if (!fs.existsSync(file)) return [];

  // A broken file must stop everything: guessing could write into the wrong world.
  const list = JSON.parse(fs.readFileSync(file, "utf-8"));
  if (!Array.isArray(list)) throw new Error("worlds.json must hold a list of worlds.");

  const worlds: WorldEntry[] = [];
  for (const raw of list) {
    const entry = toEntry(raw);
    if (!entry) {
      console.warn("[Worlds] Entry left out of worlds.json, its id or folder is not valid:", raw?.id);
    } else if (worlds.some((it) => it.id === entry.id)) {
      console.warn("[Worlds] Entry left out of worlds.json, its id is used twice:", entry.id);
    } else {
      worlds.push(entry);
    }
  }
  return worlds;
}

/**
 * The world an id stands for. The id is only ever looked up in the list, it
 * is never part of a path. No id: the world in public/ itself, else the first
 * one. An unknown id is an error, never another world.
 */
export function findWorld(publicDir: string, id?: string | null): WorldEntry | null {
  const worlds = readWorlds(publicDir);

  if (id) {
    const found = worlds.find((it) => it.id === id);
    if (!found) throw new UnknownWorldError(String(id));
    return found;
  }

  return worlds.find((it) => it.folder === "") ?? worlds[0] ?? null;
}

export function worldFolder(publicDir: string, id?: string | null): string {
  const folder = findWorld(publicDir, id)?.folder;
  return folder ? path.join(publicDir, ...folder.split("/")) : publicDir;
}

/** Every folder that holds a world's data. */
export function allWorldFolders(publicDir: string): string[] {
  const worlds = readWorlds(publicDir);
  if (worlds.length === 0) return [publicDir];
  return [...new Set(worlds.map((it) => worldFolder(publicDir, it.id)))];
}
