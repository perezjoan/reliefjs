"use client";

import { useState, useCallback, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useEffectOnce } from "./hooks/use-effect-once";
import { GameData } from "./types/game-data";
import { AuthProvider, useAuth } from "./contexts/auth-context";
import { AccessProvider, useAccess } from "./contexts/access-context";
import { PrivyAuthProvider } from "./contexts/privy-provider";
import { AvatarProvider } from "./contexts/avatar-context";
import { MaestroProvider } from "./contexts/maestro-context";
import { ClientGameService } from "./services/client-game-service";
import { currentWorldId, setCurrentWorld, studioUrl } from "./services/current-world";
import { getWorlds, type WorldList } from "./actions/worlds";
import { WorldsContext } from "./components/world-menu";
import { posToChunkKey } from "@reliefjs/world-config";
import { DialogProvider } from "./modals/context";
import { StudioLoading, StudioPage } from "./components/studio-loading";

const StudioUI = dynamic(
  () => import("./components/studio-ui").then((mod) => mod.StudioUI),
  { ssr: false, loading: () => <StudioLoading /> }
);

export interface ClientStudioPageProps {
  /** Rendered in the top bar, left of the play button — e.g. the app's account button. */
  headerActions?: ReactNode;
}

/** The editor is for builders only; the server refuses edits from anyone else regardless. */
function StudioGate({ headerActions }: ClientStudioPageProps) {
  const { me, failed, can, refresh } = useAccess();
  const { isAnonymous, login, loginWithKeplr, logout } = useAuth();

  if (!me && failed) {
    return (
      <StudioPage label="Error">
        <p role="alert" className="max-w-[420px] text-[14px] leading-[21px] text-studio-text">
          The server could not check who you are.{" "}
          {process.env.NODE_ENV === "production" &&
            "On a published site the studio needs sign-in to be set up (RELIEFJS_AUTH_MODE=privy, see the README). To edit the world on your own computer, run “pnpm dev” instead."}
        </p>
        <button type="button" className="studio-tool studio-tool-primary !h-9 !px-4" onClick={() => void refresh()}>
          Try again
        </button>
      </StudioPage>
    );
  }
  if (!me) return <StudioLoading message="Checking your access" />;
  if (can("build")) return <StudioContent headerActions={headerActions} />;

  const message = me.banned
    ? "You are banned from this world."
    : isAnonymous
      ? "Sign in to edit this world."
      : "You don't have permission to edit this world. Ask the owner for a role with Build.";

  return (
    <StudioPage label="Sign in">
      <p className="max-w-[340px] text-[14px] leading-[21px] text-studio-text">{message}</p>
      <div className="flex gap-2">
        {isAnonymous ? (
          <>
            <button type="button" onClick={login} className="studio-tool studio-tool-primary !h-9 !px-4">
              Sign in
            </button>
            <button
              type="button"
              onClick={() => void loginWithKeplr()}
              className="studio-tool !h-9 border border-studio-line-strong !px-4"
            >
              Sign in with Keplr
            </button>
          </>
        ) : (
          <button type="button" onClick={logout} className="studio-tool !h-9 border border-studio-line-strong !px-4">
            Sign out
          </button>
        )}
      </div>
    </StudioPage>
  );
}

const NO_WORLDS: WorldList = { worlds: [], current: null, unknown: false };

/** The editor camera starts at the origin. */
const STUDIO_START_CHUNK = posToChunkKey({ x: 0, y: 0, z: 0 });

function StudioContent({ headerActions }: ClientStudioPageProps) {
  const [gameData, setGameData] = useState<GameData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [worlds, setWorlds] = useState<WorldList | null>(null);

  const loadGameData = useCallback(async () => {
    try {
      const list = await getWorlds(currentWorldId());
      setWorlds(list);
      if (list.unknown) return;
      // From here on every call names this world.
      setCurrentWorld(list.current?.id);

      // Globals + the chunk the editor camera starts in (it starts at the
      // origin); the rest streams in as the camera crosses chunk borders.
      const data = await ClientGameService.getGameData(STUDIO_START_CHUNK);

      setGameData(data);
      setLoadError(null);
    } catch (error) {
      console.error("Failed to load static-scene.json", error);
      setLoadError(
        error instanceof Error ? error.message : "Unknown scene load error"
      );
    } finally {
      setReady(true);
    }
  }, []);

  useEffectOnce(() => {
    loadGameData();
  });

  if (worlds?.unknown) {
    return (
      <StudioPage label="Unknown world">
        <p className="max-w-[340px] text-[14px] leading-[21px] text-studio-text">
          There is no world with this name.{worlds.worlds.length > 0 && " Pick one to edit:"}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {worlds.worlds.map((world) => (
            <a
              key={world.id}
              href={studioUrl(world.id)}
              className="studio-tool !h-9 border border-studio-line-strong !px-4 no-underline"
            >
              {world.title}
            </a>
          ))}
        </div>
      </StudioPage>
    );
  }

  if (!ready || !gameData) {
    if (ready && loadError) {
      return (
        <StudioPage label="Error">
          <p role="alert" className="max-w-[420px] text-studio-text">
            The world could not be loaded: {loadError}
          </p>
          <button
            type="button"
            className="studio-tool studio-tool-primary !h-9 !px-4"
            onClick={() => {
              setReady(false);
              void loadGameData();
            }}
          >
            Try again
          </button>
        </StudioPage>
      );
    }

    return <StudioLoading />;
  }

  return (
    <WorldsContext.Provider value={worlds ?? NO_WORLDS}>
      <StudioUI game={gameData} headerActions={headerActions} />
    </WorldsContext.Provider>
  );
}

export default function ClientStudioPage({ headerActions }: ClientStudioPageProps = {}) {
  return (
    <MaestroProvider>
      <PrivyAuthProvider>
        <AuthProvider>
          <AccessProvider>
            <AvatarProvider>
              <DialogProvider>
                <StudioGate headerActions={headerActions} />
              </DialogProvider>
            </AvatarProvider>
          </AccessProvider>
        </AuthProvider>
      </PrivyAuthProvider>
    </MaestroProvider>
  );
}
