import { forWorld } from "./current-world";
import {
  getUploadedAssets,
  getAssetByHash,
  setUploadedAsset,
  checkUploadedAsset,
  updateUpload,
  deleteUploads,
  setOptimizedFiles,
} from "../actions/user-uploads";

export type { SetUploadOpts, CheckResult } from "../server/user-uploads-service";
export type { UserAssetUpload } from "../types/user-upload";

export const ClientUserUploadsService = {
  getUploadedAssets: forWorld(getUploadedAssets),
  getAssetByHash: forWorld(getAssetByHash),
  setUploadedAsset: forWorld(setUploadedAsset),
  checkUploadedAsset: forWorld(checkUploadedAsset),
  updateUpload: forWorld(updateUpload),
  deleteUploads: forWorld(deleteUploads),
  setOptimizedFiles: forWorld(setOptimizedFiles),
};
