import React, { useEffect, useState } from "react";
import { Engine, Space } from "@reliefjs/engine";
import { EngineFacade } from "../utils/engine-api";
import { StudioCanvas } from "./studio-canvas";
import { useEditorService } from "../contexts/editor-service-context";
import { ErrorOverlay } from "../ui/error-overlay";
import { GameData } from "../types/game-data";

/**
 * The engine holds one space at a time, and closing one takes a moment. Every
 * open and close goes through this queue, so a page that mounts the studio
 * again (React does that in development) never asks for a second space early.
 */
let queue: Promise<unknown> = Promise.resolve();

function enqueue(job: () => Promise<void>) {
  queue = queue.then(job, job);
  return queue;
}

/** Resolves when the engine has let go of the last space. */
async function engineIsFree(engine: Engine) {
  const until = Date.now() + 10_000;

  while (engine.sessionState !== "void" && Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

export function StudioScene({ game }: { game: GameData }) {
  const [errorPayloads, setErrorPayloads] = useState([]);

  const { ref } = useEditorService();

  useEffect(() => {
    const engine = Engine.getInstance();

    let wasDisposed = false;
    let hasStarted = false;
    let space: Space | null = null;

    const resize = () => {
      const container = document.getElementById("canvas-container");
      if (container) {
        engine.resize({ w: container.clientWidth, h: container.clientHeight });
      }
    };

    window.addEventListener("resize", resize);

    void enqueue(async () => {
      if (wasDisposed) return;

      try {
        await engineIsFree(engine);
        if (wasDisposed) return;

        hasStarted = true;
        resize();

        const result = await engine.createSpace({ mode: "edit", game });
        if (!result) return;

        space = result.space;

        if (wasDisposed) {
          space.destroy();
          return;
        }

        await result.reveal();
        if (wasDisposed) return;

        const upgrades = space.components._flushUpgrades();

        if (
          Object.keys(upgrades?.added ?? {})?.length ||
          Object.keys(upgrades?.removed ?? {})?.length ||
          Object.keys(upgrades?.updated ?? {})?.length
        ) {
          ref.current?.applyUpgrades(upgrades);
        }

        // Notify that the editor is ready so the UI can render
        EngineFacade.notify(EngineFacade.Events.EDITOR_STATE_CHANGED, {
          state: EngineFacade.EDITOR_STATES.READY,
        });
      } catch (err) {
        if (!wasDisposed) console.error("Could not open the world", err);
      }
    });

    engine.onError((data: any) => {
      if (wasDisposed) return;

      const error = data.error;
      const isErr = error instanceof Error;
      console.error(error);

      const payload = {
        scope: data.scope,
        message: isErr ? error.message : "Unknown error",
        stack: isErr ? error.stack : "",
        script: data.script,
        data: data.data,
      };

      setErrorPayloads((prev) => [payload, ...prev]);
    });

    return () => {
      wasDisposed = true;
      window.removeEventListener("resize", resize);

      if (!hasStarted) return;

      space?.destroy();
      EngineFacade.editor?.dispose();
    };
  }, []);

  return (
    <>
      <StudioCanvas />
      {errorPayloads.length > 0 && (
        <ErrorOverlay
          game={game}
          errors={errorPayloads}
          onClose={() => {
            setErrorPayloads([]);
          }}
        />
      )}
    </>
  );
}
