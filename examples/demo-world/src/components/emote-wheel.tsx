"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/hooks/use-store";
import { EMOTES } from "@/lib/emotes";
import { playEmote } from "@/lib/game-script";
import { gameStore } from "@/lib/game-store";

const RADIUS = 130;

/** Q: a wheel of moves. Click one or press its number; Q or Esc closes it. */
export function EmoteWheel() {
  const { started, flying } = useStore(gameStore);
  const [open, setOpen] = useState(false);
  const usable = started && !flying;

  useEffect(() => {
    if (!usable) return setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "KeyQ") {
        // The mouse has to be free to click a move.
        if (!open) document.exitPointerLock?.();
        return setOpen(!open);
      }
      if (!open) return;
      if (e.code === "Escape") return setOpen(false);
      const emote = EMOTES[Number(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? 0) - 1];
      if (emote) pick(emote.clip);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, usable]);

  const pick = (clip: string) => {
    playEmote(clip);
    setOpen(false);
  };

  if (!open || !usable) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={() => setOpen(false)}>
      <div className="relative" style={{ width: RADIUS * 2, height: RADIUS * 2 }} onClick={(e) => e.stopPropagation()}>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-sm text-white">
          Pick a move
        </div>
        {EMOTES.map((emote, i) => {
          const angle = (i / EMOTES.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <button
              key={emote.clip}
              type="button"
              onClick={() => pick(emote.clip)}
              className="absolute flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-cyan-300/40 bg-[#0b1630]/90 text-xs text-white hover:border-cyan-300 hover:bg-[#13234a]"
              style={{ left: RADIUS + Math.cos(angle) * RADIUS, top: RADIUS + Math.sin(angle) * RADIUS }}
            >
              <kbd className="mb-1 text-cyan-300">{i + 1}</kbd>
              {emote.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
