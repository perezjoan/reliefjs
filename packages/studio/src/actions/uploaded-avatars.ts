"use server";

import { runInWorld } from "../server/working-folder-service";
import { AvatarService, type Avatar } from "../server/avatar-service";
import { requirePermission } from "../server/access";

export async function getAvatars(world: string | undefined): Promise<Avatar[]> {
  return runInWorld(world, () => AvatarService.getAvatars());
}

export async function getAvatarByHash(world: string | undefined, fileHash: string
): Promise<{ url: string; urlCompressed: string | null; image?: string } | false> {
  return runInWorld(world, () => AvatarService.getAvatarByHash(fileHash));
}

export async function setAvatarData(world: string | undefined, payload: {
  url: string;
  fileHash: string;
  name: string;
  urlCompressed: string;
  image?: string;
}): Promise<{ id: string }> {
  await requirePermission("upload_assets");
  return runInWorld(world, () => AvatarService.setAvatarData(payload));
}

export async function editAvatar(world: string | undefined, avatarId: string,
  updates: { name?: string }
): Promise<boolean> {
  await requirePermission("upload_assets");
  return runInWorld(world, () => AvatarService.editAvatar(avatarId, updates));
}

export async function deleteAvatar(world: string | undefined, avatarId: string): Promise<boolean> {
  await requirePermission("upload_assets");
  return runInWorld(world, () => AvatarService.deleteAvatar(avatarId));
}

export async function verifyAvatarHash(world: string | undefined, fileHash: string): Promise<boolean> {
  return runInWorld(world, () => AvatarService.verifyUserAvatarHash(fileHash));
}
