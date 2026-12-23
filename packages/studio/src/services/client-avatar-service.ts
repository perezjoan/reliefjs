import { forWorld } from "./current-world";
import {
  getAvatars,
  getAvatarByHash,
  setAvatarData,
  editAvatar,
  deleteAvatar,
  verifyAvatarHash,
} from "../actions/uploaded-avatars";

export type { Avatar } from "../server/avatar-service";

export const ClientAvatarService = {
  getAvatars: forWorld(getAvatars),
  getAvatarByHash: forWorld(getAvatarByHash),
  setAvatarData: forWorld(setAvatarData),
  editAvatar: forWorld(editAvatar),
  deleteAvatar: forWorld(deleteAvatar),
  verifyAvatarHash: forWorld(verifyAvatarHash),
};
