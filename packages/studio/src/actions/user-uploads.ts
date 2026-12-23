"use server";

import { runInWorld } from "../server/working-folder-service";
import {
  UserUploadsService,
  type SetUploadOpts,
  type CheckResult,
} from "../server/user-uploads-service";
import { UserAssetUpload } from "../types/user-upload";
import { OptimizedFiles } from "../types/optimized-files";
import { requirePermission } from "../server/access";

export async function getUploadedAssets(world: string | undefined): Promise<UserAssetUpload[]> {
  return runInWorld(world, () => UserUploadsService.getUploadedAssets());
}

export async function getAssetByHash(world: string | undefined, hash: string
): Promise<UserAssetUpload | null> {
  return runInWorld(world, () => UserUploadsService.getAssetByHash(hash));
}

export async function setUploadedAsset(world: string | undefined, opts: SetUploadOpts
): Promise<{ success: boolean }> {
  await requirePermission("upload_assets");
  return runInWorld(world, () => UserUploadsService.setUploadedAsset(opts));
}

export async function checkUploadedAsset(world: string | undefined, hash: string
): Promise<CheckResult | null> {
  return runInWorld(world, () => UserUploadsService.checkUploadedAsset(hash));
}

export async function updateUpload(world: string | undefined, hash: string,
  data: Partial<Omit<UserAssetUpload, "hash">>
): Promise<boolean> {
  await requirePermission("upload_assets");
  return runInWorld(world, () => UserUploadsService.updateUpload(hash, data));
}

export async function deleteUploads(world: string | undefined, hashes: string[]): Promise<void> {
  await requirePermission("upload_assets");
  return runInWorld(world, () => UserUploadsService.deleteUploads(hashes));
}

export async function setOptimizedFiles(world: string | undefined, hash: string,
  files: OptimizedFiles
): Promise<boolean> {
  await requirePermission("upload_assets");
  return runInWorld(world, () => UserUploadsService.setOptimizedFiles(hash, files));
}
