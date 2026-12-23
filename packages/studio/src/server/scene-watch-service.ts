import fs, { type FSWatcher } from "fs";
import path from "path";
import { GameService, type GameRevision } from "./game-service";
import { resolveWorkingFolder } from "./working-folder-service";

type SceneChangeListener = (revision: GameRevision) => void;

const FILE_NAME = "static-scene.json";

/** One watcher per world folder. */
interface SceneWatch {
  watcher: FSWatcher;
  lastRevision: number | null;
  listeners: Set<SceneChangeListener>;
  notifyTimeout: ReturnType<typeof setTimeout> | null;
}

const stateKey = "__reliefjs_scene_watches__";

// On globalThis: the module is loaded again on each hot reload, the watchers stay.
function getWatches(): Map<string, SceneWatch> {
  const state = globalThis as typeof globalThis & { [stateKey]?: Map<string, SceneWatch> };
  return (state[stateKey] ??= new Map());
}

function broadcast(file: string, watch: SceneWatch) {
  let mtimeMs: number;
  try {
    mtimeMs = fs.statSync(file).mtimeMs;
  } catch {
    return; // being replaced: the next event brings the new file
  }

  if (mtimeMs === watch.lastRevision) return;
  watch.lastRevision = mtimeMs;
  watch.listeners.forEach((listener) => listener({ mtimeMs }));
}

async function ensureSceneWatch(): Promise<SceneWatch> {
  // Makes sure the world has a scene file, and with it the folder to watch.
  const { mtimeMs } = await GameService.getGameRevision();
  const dataDir = path.join(await resolveWorkingFolder(), "data");

  const watches = getWatches();
  const existing = watches.get(dataDir);
  if (existing) return existing;

  const file = path.join(dataDir, FILE_NAME);
  const watch: SceneWatch = {
    listeners: new Set(),
    lastRevision: mtimeMs,
    notifyTimeout: null,
    watcher: fs.watch(dataDir, (_eventType, filename) => {
      const changed = filename?.toString();
      if (changed && changed !== FILE_NAME) return;

      if (watch.notifyTimeout) clearTimeout(watch.notifyTimeout);
      watch.notifyTimeout = setTimeout(() => {
        watch.notifyTimeout = null;
        broadcast(file, watch);
      }, 25);
    }),
  };

  watch.watcher.on("error", (error) => {
    console.error("static-scene.json watcher failed", error);
    watch.watcher.close();
    watches.delete(dataDir); // the next visitor starts a new one
  });

  watches.set(dataDir, watch);
  return watch;
}

/** Revision of the scene of the current world (see runInWorld). */
export async function getCurrentSceneRevision() {
  await ensureSceneWatch();
  return GameService.getGameRevision();
}

export async function subscribeToSceneChanges(listener: SceneChangeListener) {
  const watch = await ensureSceneWatch();
  watch.listeners.add(listener);

  return () => {
    watch.listeners.delete(listener);
  };
}
