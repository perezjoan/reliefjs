"use client";

import { sharedControlState } from "@reliefjs/engine/input";
import { useEffect } from "react";
import { useStore } from "@/hooks/use-store";
import { useTouchScreen } from "@/hooks/use-touch-screen";
import { gameStore } from "@/lib/game-store";

function HoldButton({ name, label, className }: { name: string; label: string; className: string }) {
  const release = () => sharedControlState.custom.releaseButton(name);
  useEffect(() => release, []);
  return (
    <button
      type="button"
      className={`pointer-events-auto fixed flex h-16 w-16 select-none items-center justify-center rounded-full border border-white/25 bg-black/40 text-[11px] font-semibold uppercase tracking-widest text-white ${className}`}
      style={{ touchAction: "none" }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        sharedControlState.custom.pressButton(name);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
    >
      {label}
    </button>
  );
}

/** Buttons for touch screens, where there are no keys. */
export function TouchButtons() {
  const touch = useTouchScreen();
  const { flying, prompt, started } = useStore(gameStore);
  if (!touch || !started) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <HoldButton name="jump" label={flying ? "Up" : "Jump"} className="bottom-4 right-4" />
      {flying && <HoldButton name="down" label="Down" className="bottom-24 right-4" />}
      <HoldButton name="drone" label={flying ? "Land" : "Fly"} className="bottom-4 right-24" />
      {prompt && <HoldButton name="use" label="Use" className="bottom-24 right-24" />}
    </div>
  );
}
