import Emitter from "events";
import { produce, setAutoFreeze, freeze, produceWithPatches } from "immer";
import { enablePatches, Draft, Patch, applyPatches } from "immer";
import { ComponentData, GameData } from "../../types/game-data";
import { Failure, Result, Success } from "../result";
import { ClientGameService } from "../../services/client-game-service";
import { GameTreeModel } from "./game-tree-model";
import { deepEqual } from "../js";

const sp = new URLSearchParams(window.location.search);

let memory = sp.has("memory");

enablePatches();

setAutoFreeze(true);

export interface StoreOpts {
  gameData: GameData;
  userId: string;
  isAnonymous: boolean;
}

export interface SyncRemoteGameDataResult {
  changed: boolean;
  componentsChanged: boolean;
  skipped: boolean;
}

type UpdateCallback = (res: Result<true>) => unknown;

class Update {
  //
  public cbs: Array<UpdateCallback>;

  public scope: any = {};
  public components: Record<string, Patch[]> = {};

  constructor(
    public patches: Patch[],
    cbs: UpdateCallback | Array<UpdateCallback>
  ) {
    //
    this.cbs = Array.isArray(cbs) ? cbs : [cbs];

    for (let i = 0; i < this.patches.length; i++) {
      //
      const p = this.patches[i];

      let scope = p.path?.[0];

      if (scope != null) {
        //
        this.scope[scope] = true;

        if (scope === "components") {
          let id = String(p.path[1]);
          if (p.path.length >= 4 && id?.startsWith("$$batch-")) {
            id = String(p.path[3]);
          }

          this.components[id] ??= [];
          this.components[id].push(p);
        }
      }
    }
  }

  hasComponent(id: string) {
    //
    return this.components[id];
  }

  static merge(compressed: Patch[], updates: Update[]) {
    //
    return new Update(
      compressed,
      updates.flatMap((u) => u.cbs)
    );
  }
}

type Task = () => Promise<any>;

const STATE_EVENT = "state-event";
const CHUNK_CHANGE_EVENT = "chunk-change";
const SAVE_EVENT = "save-event";

/** Waits before a failed save is tried again (ms); the last one repeats. */
const RETRY_DELAYS = [1000, 2000, 5000, 10000];

export class GameDataStore {
  //
  baseState: GameData;

  _gameData: GameData;

  localPatchSet: Update[] = [];

  taskQueue: Update[] = [];

  isFlushing: boolean = false;

  flushTimeout: any;

  debounceDelay = 500;

  /** Failed tries in a row; 0 when saving works. */
  private failures = 0;

  private retryTimeout: any;

  emitter = new Emitter();

  _newSpace = false;

  _chunkKey: string | null = null;

  private _switchingChunk = false;

  private _treeModel: GameTreeModel;

  //
  constructor(public opts: StoreOpts) {
    //

    const gameData = { ...opts.gameData } as GameData;

    freeze(gameData, true);

    this.baseState = gameData;
    this._gameData = gameData;
    this._chunkKey = (opts.gameData as any)?._chunkKey ?? null;

    this._treeModel = new GameTreeModel(this);
  }

  get userId() {
    //
    return this.opts.userId;
  }

  get isAnonymous() {
    //
    return this.opts.isAnonymous;
  }

  get treeModel() {
    //
    return this._treeModel;
  }

  get gameData() {
    //
    return this._gameData;
  }

  get chunkKey() {
    return this._chunkKey;
  }

  subscribe = (cb) => {
    //

    this.emitter.on(STATE_EVENT, cb);

    return () => this.emitter.off(STATE_EVENT, cb);
  };

  onChunkChange = (cb: (key: string) => void) => {
    this.emitter.on(CHUNK_CHANGE_EVENT, cb);
    return () => this.emitter.off(CHUNK_CHANGE_EVENT, cb);
  };

  onSaveChange = (cb: () => void) => {
    this.emitter.on(SAVE_EVENT, cb);
    return () => this.emitter.off(SAVE_EVENT, cb);
  };

  /** True while edits could not be written; they are kept and tried again. */
  isSaveFailing = () => this.failures > 0;

  getState = () => {
    //
    return this.gameData;
  };

  isLocalPending(id: string) {
    //
    return this.localPatchSet.some((u) => u.hasComponent(id));
  }

  isFlushingPending(id: string) {
    //
    return this.taskQueue.some((u) => u.hasComponent(id));
  }

  isPending(id: string) {
    //
    return this.isLocalPending(id) || this.isFlushingPending(id);
  }

  hasPendingChanges() {
    return (
      this.localPatchSet.length > 0 ||
      this.taskQueue.length > 0 ||
      this.isFlushing
    );
  }

  syncRemoteGameData(nextGameData: GameData): SyncRemoteGameDataResult {
    if (this.hasPendingChanges()) {
      return {
        changed: false,
        componentsChanged: false,
        skipped: true,
      };
    }

    const currentGameData = this._gameData;
    const componentsChanged = !deepEqual(
      currentGameData.components,
      nextGameData.components
    );
    const changed = !deepEqual(currentGameData, nextGameData);

    if (!changed) {
      return {
        changed: false,
        componentsChanged: false,
        skipped: false,
      };
    }

    const gameData = { ...nextGameData } as GameData;

    freeze(gameData, true);

    this.baseState = gameData;
    this._gameData = gameData;

    this.emitter.emit(STATE_EVENT, this.gameData);

    return {
      changed: true,
      componentsChanged,
      skipped: false,
    };
  }

  updateGameData = (recipe: (state: Draft<GameData>) => void) => {
    //
    return new Promise((resolve, reject) => {
      //
      this.updateLocal(recipe, resolve, reject);

      this.updateRemote();
    });
  };

  /** Write everything now. False when it did not work within `timeout` ms. */
  async saveNow(timeout = 5000): Promise<boolean> {
    const until = Date.now() + timeout;
    clearTimeout(this.flushTimeout);
    this.flushPatches();
    // do not wait for the next try
    if (!this.isFlushing) this.flushTasks();

    while (this.hasPendingChanges() && Date.now() < until) {
      if (!this.isFlushing && this.failures > 0) return false;
      await new Promise((r) => setTimeout(r, 30));
    }

    return !this.hasPendingChanges();
  }

  /**
   * Switch to a different chunk.
   * Flushes pending changes, then loads the new chunk data.
   */
  async switchChunk(targetKey: string): Promise<void> {
    if (this._switchingChunk) return;
    if (targetKey === this._chunkKey) return;

    this._switchingChunk = true;

    try {
      // Flush any pending changes for the current chunk
      // Loading the new chunk would throw away what is not written yet
      if (!(await this.saveNow(15000))) throw new Error("There are edits that could not be saved yet");

      // Fetch new chunk data (globals + target chunk components)
      const nextGameData = await ClientGameService.switchChunk(targetKey);

      const prevGameData = this._gameData;

      const gameData = { ...nextGameData } as GameData;
      freeze(gameData, true);

      this.baseState = gameData;
      this._gameData = gameData;
      this._chunkKey = targetKey;

      this.emitter.emit(STATE_EVENT, this.gameData);
      this.emitter.emit(CHUNK_CHANGE_EVENT, targetKey);

      console.log(`Switched to chunk: ${targetKey}`);
    }
    catch (err) {
      console.error("Failed to switch chunk:", err);
    }
    finally {
      this._switchingChunk = false;
    }
  }

  private updateLocal(
    recipe: (state: Draft<GameData>) => void,
    resolve?: (v?: unknown) => void,
    reject?: (err: Error) => void
  ) {
    //
    let [gameData, patches] = produceWithPatches(this._gameData, recipe);

    this._gameData = gameData;

    if (patches.length) {
      //
      this.localPatchSet.push(
        //
        new Update(patches, (res) => {
          //
          if (res.success === true) resolve?.();
          else reject?.(new Error(res.error));
        })
      );

      this.emitter.emit(STATE_EVENT, this.gameData);
    }
  }

  private updateRemote() {
    //
    clearTimeout(this.flushTimeout);

    this.flushTimeout = setTimeout(() => {
      //
      this.flushPatches();
    }, this.debounceDelay);
  }

  private async flushPatches() {
    //
    if (this.localPatchSet.length === 0) return;

    let patches: Patch[];

    const toPersist: Update[] = this.localPatchSet;

    this.localPatchSet = [];

    if (toPersist.length > 0) {
      //
      this.baseState = produce(
        this.baseState,
        (draft) => {
          //
          applyPatches(
            draft,
            toPersist.flatMap((u) => u.patches)
          );
        },
        (_patches) => {
          //
          patches = _patches;
        }
      );

      if (patches.length) {
        //
        const task = new Update(
          patches,
          toPersist.flatMap((u) => u.cbs)
        );

        this.taskQueue.push(task);

        this.flushTasks();
      } else {
        // the edits cancelled each other out: nothing to write
        toPersist.flatMap((u) => u.cbs).forEach((cb) => cb(Success(true as const)));
      }
    }
  }

  didError = null;

  private async flushTasks() {
    //
    if (this.isFlushing) return;

    clearTimeout(this.retryTimeout);

    try {
      this.isFlushing = true;

      while (this.taskQueue.length) {
        //
        // It stays in the queue until it is written: a failed save is not lost.
        let next = this.taskQueue[0];

        try {
          console.log("sending patches", next.patches);

          if (!memory) {
            await ClientGameService.updateGame({
              id: this.gameData.id,
              patches: next.patches as any,
              chunkKey: this._chunkKey ?? undefined,
            });
          } else {
            //
            //
          }

          this.taskQueue.shift();
          this.setFailures(0);

          let res = Success(true as const);

          next.cbs.forEach((cb) => cb(res));
          //
        } catch (err) {
          //
          console.error(err);

          // resetState() may have emptied the queue meanwhile
          if (this.taskQueue[0] !== next) {
            next.cbs.forEach((cb) => cb(Failure(err.message)));
            return;
          }

          const delay = RETRY_DELAYS[Math.min(this.failures, RETRY_DELAYS.length - 1)];
          this.setFailures(this.failures + 1);
          this.retryTimeout = setTimeout(() => this.flushTasks(), delay);

          return;
        }
      }
    } finally {
      //
      this.isFlushing = false;
    }
  }

  private setFailures(count: number) {
    const changed = this.failures > 0 !== count > 0;
    this.failures = count;
    if (changed) this.emitter.emit(SAVE_EVENT);
  }

  resetState() {
    //
    clearTimeout(this.flushTimeout);
    clearTimeout(this.retryTimeout);
    this.setFailures(0);

    this.localPatchSet.length = 0;

    this.taskQueue.length = 0;

    this._gameData = this.baseState;

    this.isFlushing = false;

    this.emitter.emit(STATE_EVENT, this.gameData);
  }

  dispose() {
    clearTimeout(this.retryTimeout);
  }
}
