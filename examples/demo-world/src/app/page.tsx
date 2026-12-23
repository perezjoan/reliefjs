"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { WorldPicker } from "@/components/world-picker";
import { loadWorlds, type World } from "@/lib/worlds";

const GameScene = dynamic(
  () => import("@/components/game-scene").then((mod) => mod.GameScene),
  { ssr: false }
);

/** `/` asks which world; `/?world=district` goes straight in. */
function Start() {
  const wanted = useSearchParams().get("world");
  const [worlds, setWorlds] = useState<World[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadWorlds().then(setWorlds, (e) => setError(e.message));
  }, []);

  if (error) return <p className="p-8 text-white">{error}</p>;
  if (!worlds) return null;
  const world = worlds.find((w) => w.id === wanted);
  return world ? <GameScene world={world} /> : <WorldPicker worlds={worlds} />;
}

export default function StarterPage() {
  return (
    <Suspense>
      <Start />
    </Suspense>
  );
}
