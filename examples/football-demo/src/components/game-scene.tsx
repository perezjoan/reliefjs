"use client";

import { useEffect, useRef, useState } from "react";
import { GameUI } from "@/components/game-ui";
import { GameCanvas } from "@/components/game-canvas";
import { GameScript } from "@/lib/game-script";
import { TouchJoystick } from "@/components/touch-joystick";

export function GameScene() {
  const game = useRef<GameScript | null>(null);
  const isLoaded = useRef(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    // React Strict Mode mounts twice: start once, but clean up from either mount.
    const isFirst = !game.current;
    const gameInstance = (game.current ??= new GameScript());

    async function startGame() {
      try {
        await gameInstance.init();
        isLoaded.current = true;
        setSceneReady(true);
      } catch (err) {
        console.error("[Football] Game error:", err);
      }
    }

    if (isFirst) startGame();
    let settled = false;
    const settle = setTimeout(() => (settled = true));

    return () => {
      clearTimeout(settle);
      // Strict Mode's second mount follows at once: keep the game.
      if (!settled) return;
      // The code changed while playing: start clean, or the old world stays drawn under the new one.
      if (process.env.NODE_ENV === "development") return window.location.reload();
      if (!isLoaded.current) return;
      try {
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
      {sceneReady && <GameUI />}
    </div>
  );
}
