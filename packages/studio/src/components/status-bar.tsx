import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getCurrentSpace } from "@reliefjs/engine/internal";
import type { GeoPosition } from "@reliefjs/engine/geo/geo-reference";
import { formatLatLon } from "../utils/geo-file";
import { EngineFacade } from "../utils/engine-api";
import { useWorldEvent } from "../hooks/use-world-event";
import { useCurrentGameData } from "../contexts/game-data-context";
import { useWorldSelection } from "../hooks/use-world-selection";

type CameraReadout = ReturnType<typeof EngineFacade.editor.navigation.perspectiveControls.getReadout>;

type Axis = "x" | "y" | "z";

const AXIS_COLOR: Record<Axis, string> = {
  x: "text-studio-axis-x",
  y: "text-studio-axis-y",
  z: "text-studio-axis-z",
};

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

const getControls = () => EngineFacade.editor?.navigation?.perspectiveControls;

/** The camera, and where it is on Earth in a world with real coordinates. */
function readCamera(): (CameraReadout & { place?: GeoPosition }) | null {
  try {
    const readout = getControls()?.getReadout();
    if (!readout) return null;

    const geo = getCurrentSpace()?.components.byType("geo-reference")[0]?.reference;
    if (!geo) return readout;

    // the compass then shows the real north
    const bearing = (((readout.bearing + geo.heading) % 360) + 360) % 360;
    return { ...readout, bearing, compass: COMPASS[Math.round(bearing / 45) % 8], place: geo.toGeo(readout) };
  } catch {
    // the editor is being taken down
    return null;
  }
}

/** Frames per second, counted from the browser's own frames. */
function useFps() {
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    let frames = 0;
    let from = performance.now();
    let id = 0;

    const tick = (now: number) => {
      frames++;
      if (now - from >= 1000) {
        setFps(Math.round((frames * 1000) / (now - from)));
        frames = 0;
        from = now;
      }
      id = requestAnimationFrame(tick);
    };

    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  return fps;
}

function AxisField({ axis, value }: { axis: Axis; value?: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value == null ? "" : value.toFixed(1));

  const commit = () => {
    const next = parseFloat((draft ?? "").replace(",", "."));
    if (Number.isFinite(next)) getControls()?.setCameraAxis(axis, next);
  };

  return (
    <label className="flex cursor-text items-center gap-1" title={`Camera ${axis.toUpperCase()}, type a value and press Enter`}>
      <span className={`font-semibold uppercase ${AXIS_COLOR[axis]}`}>{axis}</span>
      <input
        data-noundo={true}
        type="text"
        inputMode="decimal"
        aria-label={`Camera position ${axis.toUpperCase()}`}
        className="h-[18px] w-[58px] rounded-studio-sm border border-studio-line bg-studio-field px-1 text-right text-[11px] text-studio-text outline-none focus:border-studio-accent"
        value={shown}
        disabled={value == null}
        onFocus={(e) => {
          setDraft(shown);
          e.currentTarget.select();
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            commit();
            e.currentTarget.blur();
          } else if (e.key === "Tab") {
            commit();
          } else if (e.key === "Escape") {
            e.currentTarget.blur();
          }
        }}
        onKeyUp={(e) => e.stopPropagation()}
      />
    </label>
  );
}

function Compass({ bearing }: { bearing: number }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="10.5" className="stroke-studio-line-strong" strokeWidth="1.5" />
      {/* the needle shows where north is on the screen */}
      <g transform={`rotate(${-bearing} 12 12)`}>
        <path d="M12 3.500 15.500 12h-7z" className="fill-studio-orange" />
        <path d="M12 20.500 15.500 12h-7z" className="fill-studio-line-strong" />
      </g>
    </svg>
  );
}

function Cell({ children, className = "", title }: { children: React.ReactNode; className?: string; title?: string }) {
  return (
    <div title={title} className={`flex h-full shrink-0 items-center gap-1.5 border-l border-studio-line px-2.5 ${className}`}>
      {children}
    </div>
  );
}

export function StatusBar({ ready, objectCount }: { ready: boolean; objectCount?: number }) {
  const [camera, setCamera] = useState<ReturnType<typeof readCamera>>(null);
  const { allSelected } = useWorldSelection();
  const fps = useFps();
  const { store } = useCurrentGameData();
  const saveFailing = useSyncExternalStore(store.onSaveChange, store.isSaveFailing, () => false);

  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => setCamera(readCamera()), 100);
    return () => clearInterval(id);
  }, [ready]);

  return (
    <footer
      aria-label="Status"
      className="fixed bottom-0 left-0 z-[101] flex h-[var(--studio-bottom)] w-full items-center overflow-hidden whitespace-nowrap border-t border-studio-line bg-studio-panel text-[11px] tabular-nums leading-[14px] text-studio-muted"
    >
      <div className="flex shrink-0 items-center gap-2.5 px-2.5">
        <AxisField axis="x" value={camera?.x} />
        <AxisField axis="y" value={camera?.y} />
        <AxisField axis="z" value={camera?.z} />
      </div>

      <Cell className="w-[92px]" title="Heading: 0 is north">
        <Compass bearing={camera?.bearing ?? 0} />
        <span className="text-studio-text">{camera ? `${Math.round(camera.bearing) % 360}°` : "-"}</span>
        <span>{camera?.compass}</span>
      </Cell>
      <Cell className="w-[86px]" title="Tilt of the camera">
        Pitch <span className="text-studio-text">{camera ? `${Math.round(camera.pitch)}°` : "-"}</span>
      </Cell>
      <Cell title="Part of the world the camera is in">
        Chunk <span className="text-studio-text">{camera?.chunkKey ?? "-"}</span>
      </Cell>
      {camera?.place && (
        <Cell title="Latitude, longitude and altitude of the camera">
          <span className="text-studio-text">{formatLatLon(camera.place)}</span>
          Alt <span className="text-studio-text">{camera.place.altitude.toFixed(1)} m</span>
        </Cell>
      )}
      {camera?.fastMode && <Cell className="text-studio-orange">Fast camera</Cell>}

      <div className="ml-auto flex h-full items-center">
        {saveFailing && (
          <div role="alert" className="flex h-full items-center bg-studio-error px-2.5 font-semibold text-white">
            Not saved. Keep this page open: trying again
          </div>
        )}
        {allSelected.length > 0 && (
          <Cell className="text-studio-cyan">{allSelected.length} selected</Cell>
        )}
        <Cell>
          Objects <span className="text-studio-text">{objectCount ?? "-"}</span>
        </Cell>
        <Cell className="w-[70px]">
          FPS <span className="text-studio-text">{fps ?? "-"}</span>
        </Cell>
      </div>
    </footer>
  );
}

/** Short messages of the 3D view, such as "Chunk 1_0". */
export function EditorNotice() {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<number>(0);

  useWorldEvent(EngineFacade.Events.EDITOR_NOTICE, (event: { text: string; duration?: number }) => {
    setText(event.text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setText(null), event.duration ?? 2000);
  });

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div role="status" className="pointer-events-none fixed left-1/2 top-[calc(var(--studio-top)+12px)] z-[90] -translate-x-1/2">
      {text && (
        <span className="block max-w-[520px] rounded-studio border border-studio-line-strong bg-studio-panel px-3 py-1.5 text-[12px] leading-[16px] text-studio-text">
          {text}
        </span>
      )}
    </div>
  );
}
