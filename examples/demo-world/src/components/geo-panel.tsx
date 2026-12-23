"use client";

import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { Camera, Engine } from "@reliefjs/engine";
import { useStore } from "@/hooks/use-store";
import { getGeoView, playerPosition, turnCamera } from "@/lib/game-script";
import { gameStore } from "@/lib/game-store";
import { readable, type Clicked, type GeoView } from "@/lib/geo-view";

const BOX = "rounded-md border border-white/10 bg-[#070e1f]/85 text-white [color-scheme:dark]";

/** Layers, sun and clicked values, in a world with real coordinates. */
export function GeoPanel({ credit }: { credit?: string }) {
  const { started, paused } = useStore(gameStore);
  const view = getGeoView();
  if (!view || !started || paused) return null;
  return <Panel view={view} credit={credit} />;
}

function Panel({ view, credit }: { view: GeoView; credit?: string }) {
  const [open, setOpen] = useState(() => window.innerWidth >= 768);
  const [clicked, setClicked] = useState<Clicked | null>(null);
  useCanvasMouse((x, y) => setClicked(view.pick(x, y, Camera.current)));

  return (
    <>
      <div className="fixed right-4 top-4 z-40 flex max-h-[calc(100vh-7rem)] w-72 flex-col items-stretch gap-3 text-sm">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${BOX} self-end px-3 py-2 hover:border-[#5ad2ff]`}>
          {open ? "Hide the map tools" : "Map tools"}
        </button>
        {open && (
          <div className={`${BOX} overflow-y-auto p-4`}>
            {view.sun && <SunSection view={view} />}
            <LayerSection view={view} />
            {credit && <p className="mt-4 border-t border-white/10 pt-3 text-xs leading-relaxed text-white/60">{credit}</p>}
          </div>
        )}
      </div>
      <div className="fixed left-4 top-4 z-40 flex w-72 flex-col gap-3 text-sm max-md:w-[calc(100vw-10rem)]">
        <Coordinates view={view} />
        {clicked && (
          <div className={`${BOX} max-h-[60vh] overflow-y-auto p-4 max-md:mt-12`} role="status">
            <div className="mb-2 flex items-start justify-between gap-3">
              <h2 className="min-w-0 break-words text-base font-semibold">{clicked.title}</h2>
              <button type="button" onClick={() => setClicked(null)} className="shrink-0 text-white/70 hover:text-white">Close</button>
            </div>
            <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-1">
              {clicked.rows.map(([name, value]) => (
                <div key={name} className="contents">
                  <dt className="text-white/65">{name}</dt>
                  <dd className="break-words text-right tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="[&+section]:mt-4 [&+section]:border-t [&+section]:border-white/10 [&+section]:pt-4">
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Legend({ title, entries }: { title?: string; entries: { color: string; label: string }[] }) {
  return (
    <div className="my-2">
      {title && <p className="mb-1 text-xs text-white/65">{title}</p>}
      <ul className="space-y-0.5 text-xs">
        {entries.map((e, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="h-3 w-5 shrink-0 rounded-sm" style={{ background: e.color }} />
            <span className="tabular-nums">{e.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Where the player is on Earth. */
function Coordinates({ view }: { view: GeoView }) {
  const text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const show = () => {
      const player = playerPosition();
      if (text.current && player) text.current.textContent = view.coordinates(player);
    };
    show();
    const timer = setInterval(show, 200);
    return () => clearInterval(timer);
  }, [view]);
  return (
    <div className={`${BOX} px-4 py-2`}>
      {view.place.data.name && <p className="font-semibold">{view.place.data.name}</p>}
      <span ref={text} className="tabular-nums text-white/80" />
    </div>
  );
}

const clock = (hours: number) => {
  const m = Math.round(hours * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

function SunSection({ view }: { view: GeoView }) {
  const sun = view.sun!;
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [hours, setHours] = useState<"off" | "counting" | "on">(sun.hoursMap ? "on" : "off");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setInterval(() => sun.playing && redraw(), 100);
    return () => clearInterval(timer);
  }, [sun]);

  const count = async () => {
    setHours("counting");
    setError("");
    try {
      await sun.showHours();
      setHours("on");
    } catch (e: any) {
      if (e.name === "AbortError") return;
      setError(e.message);
      setHours("off");
    }
  };
  const setDate = (date: string) => {
    if (!date) return;
    sun.set(date, sun.time);
    if (hours !== "off") void count();
    redraw();
  };
  const times = sun.times;

  return (
    <Section title="Sun and shade">
      <div className="flex items-center justify-between gap-3">
        <input
          type="date"
          aria-label="Date"
          value={sun.date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded border border-white/20 bg-transparent px-2 py-1 [color-scheme:dark]"
        />
        <span className="text-lg font-semibold tabular-nums">{clock(sun.time)}</span>
      </div>
      <input
        type="range"
        aria-label="Time of day"
        aria-valuetext={clock(sun.time)}
        min={0}
        max={23.95}
        step={0.05}
        value={sun.time}
        onChange={(e) => {
          sun.set(sun.date, Number(e.target.value));
          redraw();
        }}
        className="my-2 w-full accent-[#5ad2ff]"
      />
      {times && (
        <p className="text-xs text-white/70">
          {times.sunrise !== null && times.sunset !== null
            ? `Sunrise ${clock(times.sunrise)}, sunset ${clock(times.sunset)}`
            : times.noonElevation > 0 ? "The sun does not set" : "The sun does not rise"}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          onClick={() => {
            sun.playing = !sun.playing;
            redraw();
          }}
        >
          {sun.playing ? "Stop the clock" : "Play the day"}
        </Button>
        <Button
          disabled={hours === "counting"}
          onClick={() => {
            if (hours !== "on") return void count();
            sun.hideHours();
            setHours("off");
          }}
        >
          {hours === "on" ? "Hide hours of sun" : hours === "counting" ? "Counting…" : "Hours of sun"}
        </Button>
      </div>
      {error && <p className="mt-2 text-[#ffb4a8]">{error}</p>}
      {hours === "on" && <Legend title="Hours of direct sun that day, with a clear sky" entries={sun.hoursLegend} />}
    </Section>
  );
}

function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="rounded border border-white/25 px-3 py-1.5 hover:border-[#5ad2ff] hover:text-[#5ad2ff] disabled:pointer-events-none disabled:opacity-60"
    />
  );
}

const firstLooks = new WeakMap<object, { property: string; unit: string }>();

function LayerSection({ view }: { view: GeoView }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let gone = false;
    for (const l of view.layers) void l.loaded.then(() => !gone && redraw());
    const stops = view.layers.map((l) => l.onLegendChange(redraw));
    return () => {
      gone = true;
      stops.forEach((stop) => stop());
    };
  }, [view]);
  if (!view.layers.length) return null;

  const change = (layer: GeoView["layers"][number], data: Record<string, unknown>) => {
    layer.setData(data as any);
    // The legend follows by itself once the layer is drawn again.
    redraw();
  };
  /** The unit belongs to the column the layer came with. */
  const colourBy = (layer: GeoView["layers"][number], property: string) => {
    if (!firstLooks.has(layer)) firstLooks.set(layer, { property: layer.data.property ?? "", unit: layer.data.unit ?? "" });
    const first = firstLooks.get(layer)!;
    change(layer, { property, unit: property === first.property ? first.unit : "" });
  };

  return (
    <Section title="Data layers">
      <ul className="space-y-2">
        {view.layers.map((layer) => {
          const shown = layer.data.visible !== false;
          return (
            <li key={layer.data.id}>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={shown} onChange={() => change(layer, { visible: !shown })} className="h-4 w-4 accent-[#5ad2ff]" />
                {layer.data.name}
              </label>
              {layer.error && <p className="ml-6 text-xs text-[#ffb4a8]">{layer.error}</p>}
              {shown && layer.table && (
                <div className="ml-6">
                  {layer.data.property && layer.table.columns.length > 1 && (
                    <label className="mt-1 flex items-center gap-2 text-xs text-white/65">
                      Colour by
                      <select
                        value={layer.data.property}
                        onChange={(e) => colourBy(layer, e.target.value)}
                        className="min-w-0 flex-1 rounded border border-white/20 bg-[#0c1730] px-1 py-1 text-white"
                      >
                        {layer.table.columns
                          .filter((c) => c.type === "number" || (c.values?.length ?? 0) < 50)
                          .map((c) => (
                            <option key={c.name} value={c.name}>{readable(c.name)}</option>
                          ))}
                      </select>
                    </label>
                  )}
                  <Legend entries={layer.legend.entries} title={layer.legend.unit || undefined} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** In these worlds the mouse stays free: drag to look around, click to ask. */
function useCanvasMouse(onClick: (x: number, y: number) => void) {
  const latest = useRef(onClick);
  latest.current = onClick;
  useEffect(() => {
    const canvas = Engine.getInstance().canvas as HTMLCanvasElement;
    let from: { x: number; y: number; moved: boolean } | null = null;
    const down = (e: PointerEvent) => {
      if (e.isPrimary && e.button === 0) from = { x: e.clientX, y: e.clientY, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!from || !e.isPrimary) return;
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 5) from.moved = true;
      if (from.moved && e.pointerType === "mouse") turnCamera(-e.movementX, -e.movementY);
    };
    const up = (e: PointerEvent) => {
      if (!from || !e.isPrimary) return;
      const { moved } = from;
      from = null;
      if (moved || e.target !== canvas) return;
      const box = canvas.getBoundingClientRect();
      latest.current(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);
}
