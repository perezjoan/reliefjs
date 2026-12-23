import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { getCurrentSpace } from "@reliefjs/engine/internal";
import { applyGameDataToSpace } from "@reliefjs/engine/space/hot-reload";
import { GameData } from "../types/game-data";
import { GameDataStore } from "../utils/game-data/game-data-store";
import { ClientGameService } from "../services/client-game-service";
import { currentWorldId } from "../services/current-world";
import { deepEqual } from "../utils/js";
import { useAuth } from "./auth-context";
import emitter from "@reliefjs/engine/internal/engine-emitter";

export interface GameDataContextProps {
  gameData: GameData;
  children: React.ReactNode;
}

export interface GameDataContextState {
  gameData: GameData;
  store: GameDataStore;
}

const CHUNK_CHANGED = "CHUNK_CHANGED";

function getSceneEventsUrl() {
  const world = currentWorldId();
  return "/api/studio/scene-events" + (world ? `?world=${encodeURIComponent(world)}` : "");
}

function parseSceneRevision(event: MessageEvent) {
  try {
    const payload = JSON.parse(event.data);
    return typeof payload?.mtimeMs === "number" ? payload.mtimeMs : null;
  } catch {
    return null;
  }
}

export const GameDataContext = createContext<GameDataContextState>(null);

export function GameDataProvider({
  gameData: _seed,
  children,
}: GameDataContextProps) {
  const { user, isAnonymous } = useAuth();

  const store = useMemo(() => {
    return new GameDataStore({
      gameData: _seed,
      userId: user.uid,
      isAnonymous,
    });
  }, [_seed.id, user.uid, isAnonymous]);

  const gameData = useSyncExternalStore(
    store.subscribe,
    store.getState,
    () => _seed
  );

  const lastRevisionRef = useRef<number | null>(null);
  const isSyncingRef = useRef(false);
  const lastSyncErrorRef = useRef<string | null>(null);

  // ── Scene sync (file watcher) ──
  useEffect(() => {
    let disposed = false;
    let hasServerPush = false;
    let hasLoggedSceneEventsError = false;
    let sceneEvents: EventSource | null = null;

    const logSceneEventsError = (message: string, error?: unknown) => {
      if (disposed || hasLoggedSceneEventsError) return;
      hasLoggedSceneEventsError = true;
      if (error == null) { console.error(message); return; }
      console.error(message, error);
    };

    const syncRemoteGameData = async (mtimeHint?: number | null) => {
      if (disposed || isSyncingRef.current) return;
      isSyncingRef.current = true;

      try {
        const { mtimeMs } =
          typeof mtimeHint === "number"
            ? { mtimeMs: mtimeHint }
            : await ClientGameService.getGameRevision();

        if (disposed) return;

        if (lastRevisionRef.current != null && mtimeMs === lastRevisionRef.current) {
          lastSyncErrorRef.current = null;
          return;
        }

        const prevGameData = store.gameData;
        const nextGameData = await ClientGameService.getGameData(store._chunkKey || undefined);

        if (disposed) return;
        if (store.hasPendingChanges()) return;

        const componentsChanged = !deepEqual(prevGameData.components, nextGameData.components);
        if (componentsChanged) {
          applyGameDataToSpace(getCurrentSpace(), prevGameData, nextGameData);
        }

        const syncResult = store.syncRemoteGameData(nextGameData);
        if (syncResult.skipped) return;

        lastRevisionRef.current = mtimeMs;
        lastSyncErrorRef.current = null;
      } catch (error) {
        if (disposed) return;
        const message = error instanceof Error ? error.message : "Unknown sync error";
        if (message !== lastSyncErrorRef.current) {
          console.error("Failed to sync scene data into studio", error);
          lastSyncErrorRef.current = message;
        }
      } finally {
        isSyncingRef.current = false;
      }
    };

    if (typeof EventSource !== "function") {
      logSceneEventsError("EventSource is not available; realtime scene sync is disabled.");
    } else {
      const sceneEventsUrl = getSceneEventsUrl();
      sceneEvents = new EventSource(sceneEventsUrl);

      const onServerPush = (event: MessageEvent) => {
        hasServerPush = true;
        syncRemoteGameData(parseSceneRevision(event));
      };

      sceneEvents.addEventListener("ready", onServerPush);
      sceneEvents.addEventListener("scene-change", onServerPush);
      sceneEvents.addEventListener("ping", () => { hasServerPush = true; });

      sceneEvents.onerror = (error) => {
        if (disposed || hasServerPush) return;
        logSceneEventsError(
          `Failed to connect to ${sceneEventsUrl}; realtime scene sync is disabled.`,
          error
        );
      };
    }

    return () => {
      disposed = true;
      sceneEvents?.close();
    };
  }, [store]);

  // ── Leaving the page with edits that are not written yet ──
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!store.hasPendingChanges()) return;
      void store.saveNow();
      event.preventDefault();
      // older browsers
      event.returnValue = "";
    };
    // a hidden tab can be closed without any other event
    const onHidden = () => {
      if (document.visibilityState === "hidden" && store.hasPendingChanges()) void store.saveNow();
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [store]);

  // ── Chunk switching (editor camera boundary crossing) ──
  useEffect(() => {
    const onChunkChanged = async (event: { chunkKey: string }) => {
      const prevGameData = store.gameData;

      await store.switchChunk(event.chunkKey);

      const nextGameData = store.gameData;
      const space = getCurrentSpace();

      if (space) {
        applyGameDataToSpace(space, prevGameData, nextGameData);
      }
    };

    emitter.on(CHUNK_CHANGED, onChunkChanged);

    return () => {
      emitter.off(CHUNK_CHANGED, onChunkChanged);
    };
  }, [store]);

  return (
    <GameDataContext.Provider value={{ gameData, store }}>
      {children}
    </GameDataContext.Provider>
  );
}

export function useCurrentGameData() {
  return useContext(GameDataContext);
}
