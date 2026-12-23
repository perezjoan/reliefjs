"use client";

import { gameStore } from "@/lib/game-store";
import { startGame } from "@/lib/game-script";
import { useStore } from "@/hooks/use-store";
import { useTouchScreen } from "@/hooks/use-touch-screen";
import type { World } from "@/lib/worlds";
import { getGeoView } from "@/lib/game-script";
import { GeoPanel } from "./geo-panel";
import { EmoteWheel } from "./emote-wheel";
import { TouchButtons } from "./touch-buttons";

function StartScreen() {
  const state = useStore(gameStore);

  if (state.started) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col cursor-pointer"
      onClick={() => startGame()}
    >
      <div className="bg-black/80 py-5" />
      <div className="flex-1" />
      <div className="bg-black/80 py-5 text-center text-white text-xl">
        <em className="font-bold not-italic italic">Click</em> to start!
      </div>
    </div>
  );
}

function PauseIndicator() {
  const state = useStore(gameStore);

  if (!state.paused) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 pointer-events-none">
      <div className="text-white text-4xl font-bold">PAUSED</div>
    </div>
  );
}

function Prompt() {
  const { prompt, started } = useStore(gameStore);

  if (!prompt || !started) return null;

  return (
    <div className="fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-lg bg-black/70 px-4 py-2 text-lg text-white pointer-events-none">
      <kbd className="mr-3 rounded bg-white/20 px-2">E</kbd>
      {prompt}
    </div>
  );
}

const ON_FOOT = [["WASD", "Walk"], ["Shift", "Run"], ["Space", "Jump"], ["F", "Drone"], ["Q", "Moves"]];
const MAP = [["Drag", "Look"], ["Click", "Values"]];
const DRONE = [["WASD", "Fly"], ["Space", "Up"], ["Shift", "Down"], ["F", "Land"]];

/** The keys that work now. */
function Keys() {
  const { started, flying } = useStore(gameStore);
  if (useTouchScreen() || !started) return null;
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-30 hidden md:flex -translate-x-1/2 gap-4 rounded-md border border-white/10 bg-[#070e1f]/75 px-4 py-2 text-sm text-white/80">
      {[...(flying ? DRONE : ON_FOOT), ...(getGeoView() ? MAP : [])].map(([key, label]) => (
        <span key={key} className="whitespace-nowrap">
          <kbd className="mr-1.5 font-semibold text-[#5ad2ff]">{key}</kbd>
          {label}
        </span>
      ))}
    </div>
  );
}

/** Back to the choice of worlds. */
function Worlds() {
  const { started } = useStore(gameStore);
  // On touch screens the joystick is at the bottom, on any size
  const place = useTouchScreen() ? "top-20" : "top-20 md:bottom-4 md:top-auto";
  if (!started) return null;
  return (
    <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} className={`${place} fixed left-4 z-40 rounded-md border border-white/10 bg-[#070e1f]/75 px-3 py-2 text-sm text-white/80 hover:border-[#5ad2ff] hover:text-white`}>
      Other worlds
    </a>
  );
}

export function GameUI({ world }: { world: World }) {
  // After a click the keys belong to the game again: Space must not press the button once more.
  const release = (e: React.MouseEvent) => {
    if (e.detail === 0) return; // done with the keyboard
    setTimeout(() => {
      const element = document.activeElement as HTMLElement | null;
      if (element?.matches("button, a, input[type=checkbox], input[type=range]")) element.blur();
    });
  };

  return (
    <div className="contents" onClick={release}>
      <StartScreen />
      <PauseIndicator />
      <Prompt />
      <Keys />
      <GeoPanel credit={world.credit} />
      <Worlds />
      <EmoteWheel />
      <TouchButtons />
    </div>
  );
}
