import { AsyncLocalStorage } from "async_hooks";
import path from "path";
import { allWorldFolders, worldFolder } from "./worlds-service";

const DEFAULT_WORKING_FOLDER = path.join(process.cwd(), "public");

/** The folder of the world the current request is about. */
const current = new AsyncLocalStorage<string>();

/**
 * Run `fn` for one world. Each request says which world it means (the studio
 * sends the id with every call), so two tabs with two worlds never mix.
 */
export async function runInWorld<T>(world: string | null | undefined, fn: () => T | Promise<T>): Promise<T> {
  return current.run(worldFolder(DEFAULT_WORKING_FOLDER, world), async () => fn());
}

/** Run `fn` once for every world of the app. */
export async function forEachWorld(fn: () => Promise<void>): Promise<void> {
  for (const folder of allWorldFolders(DEFAULT_WORKING_FOLDER)) await current.run(folder, fn);
}

/** The folder whose `data/` belongs to the world of this request. */
export async function resolveWorkingFolder(): Promise<string> {
  return current.getStore() ?? worldFolder(DEFAULT_WORKING_FOLDER);
}

/** The app's public/ folder: uploaded files live here, shared by all worlds. */
export function getDefaultWorkingFolder(): string {
  return DEFAULT_WORKING_FOLDER;
}
