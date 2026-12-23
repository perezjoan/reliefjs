"use server";

import { runInWorld } from "../server/working-folder-service";
import { Patch } from "immer";
import { GameData } from "../types/game-data";
import {
  GameRevision,
  GameService,
  type ChunkConfig,
} from "../server/game-service";
import { getAccessStore, requirePermission } from "../server/access";

// Reads stay open — the scene is served from public/ anyway. Every write
// checks the caller's permission first.

export async function getGameData(world: string | undefined, chunkKey?: string): Promise<GameData> {
  return runInWorld(world, () => GameService.getGameData(chunkKey));
}

export async function getGameRevision(world: string | undefined): Promise<GameRevision> {
  return runInWorld(world, () => GameService.getGameRevision());
}

export async function updateGame(world: string | undefined, opts: {
  id: string;
  patches: Patch[];
  chunkKey?: string;
}): Promise<{ success: boolean }> {
  await requirePermission("build");
  return runInWorld(world, () => GameService.updateGame(opts));
}

export async function switchChunk(world: string | undefined, targetKey: string): Promise<GameData> {
  return runInWorld(world, () => GameService.switchChunk(targetKey));
}

export async function listChunks(world: string | undefined): Promise<string[]> {
  return runInWorld(world, () => GameService.listChunks());
}

export async function getChunkConfig(world: string | undefined, key: string): Promise<ChunkConfig> {
  return runInWorld(world, () => GameService.getChunkConfig(key));
}

export async function deleteChunk(world: string | undefined, key: string): Promise<{ success: boolean; removed: number }> {
  await requirePermission("manage_world");
  return runInWorld(world, () => GameService.deleteChunk(key));
}

export async function setChunkConfig(world: string | undefined, key: string,
  config: ChunkConfig,
): Promise<{ success: boolean; error?: string }> {
  await requirePermission("manage_world");

  // Only real roles can guard a chunk.
  const roleIds = new Set((await getAccessStore().read()).roles.map((r) => r.id));
  const auth = (Array.isArray(config?.auth) ? config.auth : []).filter((id) => roleIds.has(id));

  return runInWorld(world, () => GameService.setChunkConfig(key, { ...config, auth }));
}
