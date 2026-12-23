"use server";

import { findWorld, readWorlds, UnknownWorldError } from "../server/worlds-service";
import { getDefaultWorkingFolder } from "../server/working-folder-service";

export interface WorldOption {
  id: string;
  title: string;
}

export interface WorldList {
  /** Empty for an app with one world. */
  worlds: WorldOption[];
  /** The world the id stands for; null when the app has one world, or when `unknown`. */
  current: WorldOption | null;
  unknown: boolean;
}

/** The worlds of this app, public information like the scenes themselves. */
export async function getWorlds(world: string | undefined): Promise<WorldList> {
  const publicDir = getDefaultWorkingFolder();
  const worlds = readWorlds(publicDir).map(({ id, title }) => ({ id, title }));

  try {
    const entry = findWorld(publicDir, world);
    return { worlds, current: entry && { id: entry.id, title: entry.title }, unknown: false };
  } catch (err) {
    if (err instanceof UnknownWorldError) return { worlds, current: null, unknown: true };
    throw err;
  }
}
