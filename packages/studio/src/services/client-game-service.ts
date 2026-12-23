import { forWorld } from "./current-world";
import {
  getGameData,
  getGameRevision,
  updateGame,
  switchChunk,
  listChunks,
  getChunkConfig,
  setChunkConfig,
  deleteChunk,
} from "../actions/game";
import { getAuthStatus } from "../actions/auth";
import {
  addMember,
  createRole,
  deleteRole,
  getMyAccess,
  listAccess,
  listRoles,
  removeMember,
  reorderRoles,
  setBanned,
  setMemberRoles,
  updateRole,
} from "../actions/access";

export const ClientGameService = {
  getAuthStatus,
  getGameData: forWorld(getGameData),
  getGameRevision: forWorld(getGameRevision),
  updateGame: forWorld(updateGame),
  switchChunk: forWorld(switchChunk),
  listChunks: forWorld(listChunks),
  getChunkConfig: forWorld(getChunkConfig),
  setChunkConfig: forWorld(setChunkConfig),
  deleteChunk: forWorld(deleteChunk),
  getRoles: listRoles,
  getMyAccess,
  listAccess,
  createRole,
  updateRole,
  deleteRole,
  reorderRoles,
  addMember,
  setMemberRoles,
  removeMember,
  setBanned,
};
