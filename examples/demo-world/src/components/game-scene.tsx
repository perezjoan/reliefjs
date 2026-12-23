"use client";

import { useEffect, useRef, useState } from "react";
import { GameUI } from "@/components/game-ui";
import { GameCanvas } from "@/components/game-canvas";
import { GameScript } from "@/lib/game-script";
import type { World } from "@/lib/worlds";
import { TouchJoystick } from "@/components/touch-joystick";

export interface GameSceneProps {
  world: World;
  onLoad?: () => void;
}

export function GameScene({ world, onLoad }: GameSceneProps) {
  const game = useRef<GameScript | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // React Strict Mode mounts twice: start once, but clean up from either mount.
    const isFirst = !game.current;
    const gameInstance = (game.current ??= new GameScript(world));

    async function startGame() {
      try {
        console.log("[Game] Starting game initialization");
        // init() handles space creation internally using createSpace
        await gameInstance.init();
        console.log("[Game] Game initialized!");
        setSceneReady(true);
        onLoad?.();
      } catch (err) {
        console.error("[Game] Game error:", err);
        setFailed(true);
      }
    }

    if (isFirst) startGame();
    let settled = false;
    const settle = setTimeout(() => (settled = true));

    return () => {
      clearTimeout(settle);
      // Strict Mode's second mount follows at once: keep the game.
      if (!settled) return;
      // Code changed while the world was open: start clean, or the old world stays drawn under the new one.
      if (process.env.NODE_ENV === "development") return window.location.reload();
      try {
        console.log("[Game] Game disposed");
        gameInstance.dispose();
      } catch (err) {
        console.error("Dispose Error", err);
      }
    };
  }, []);

  return (
    <div className="relative h-screen w-screen">
      <GameCanvas />
      {sceneReady && <TouchJoystick />}
      {!sceneReady && <Loading world={world} failed={failed} />}
      {sceneReady && <GameUI world={world} />}
    </div>
  );
}

function Loading({ world, failed }: { world: World; failed: boolean }) {
  return (
    <div className="absolute inset-0 z-50 flex items-end bg-[#070e1f] text-white">
      {world.image && <img src={world.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
      <div className="relative p-8" role="status">
        <p className="text-2xl font-semibold">{world.title}</p>
        <p className="mt-1 text-white/80">{failed ? "This world could not be loaded." : "Loading…"}</p>
        {failed && <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} className="mt-3 inline-block underline">Choose another world</a>}
      </div>
    </div>
  );
}
