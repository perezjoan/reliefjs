"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { WorldPicker } from "@/components/world-picker";
import { WORLDS } from "@/lib/worlds";

const Loading = () => <p className="grid min-h-screen place-items-center text-white/75">Loading…</p>;

const GameScene = dynamic(
  () => import("@/components/game-scene").then((mod) => mod.GameScene),
  { ssr: false, loading: () => <Loading /> }
);

/** `/` asks which world; `/?world=district` goes straight in. */
function Start() {
  const wanted = useSearchParams().get("world");
  const world = WORLDS.find((w) => w.id === wanted);
  return world ? <GameScene world={world} /> : <WorldPicker worlds={WORLDS} />;
}

/** The start screen is in the page itself, for search engines and slow connections. */
export default function StarterPage() {
  return (
    <Suspense
      fallback={
        <>
          <div className="first-picker"><WorldPicker worlds={WORLDS} /></div>
          <div className="first-loading"><Loading /></div>
        </>
      }
    >
      <Start />
    </Suspense>
  );
}
