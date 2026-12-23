import { useMemo, useRef, useState } from "react";
import { getCurrentSpace } from "@reliefjs/engine/internal";
import { sunPosition, sunTimes, zonedTime } from "@reliefjs/engine/geo/sun";
import type { StudioControlDescriptor } from "@reliefjs/engine-edit/component-editor/studio-control";
import { getOrCreateEditor } from "@reliefjs/engine-edit/editors/editor-registry";
import type { SunComponent } from "@reliefjs/engine/space/components/sun/sun-component";
import Icon from "../../../../ui/icon";
import { useLiveValue } from "../../../../hooks/use-live-value";
import { useDispatcher } from "../../dispatcher";
import { useInput } from "../../use-input";
import { FIELD } from "./fields";

/** 15.5 -> "15:30" */
export function clock(hours: number): string {
  const minutes = Math.round(hours * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

const DIRECTIONS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

export function DateField({ config }: { config: StudioControlDescriptor }) {
  const { value, onChange } = useInput({ source: config.value, onChange: config.onChange });

  return (
    <input
      type="date"
      data-noundo={true}
      aria-label="Date"
      className={`${FIELD} border-studio-line [color-scheme:dark]`}
      value={value ?? ""}
      min="1950-01-01"
      max="2050-12-31"
      onKeyDown={(e) => e.stopPropagation()}
      onChange={(e) => {
        // empty while a part of the date is being typed
        if (e.target.value) onChange(e.target.value, false);
      }}
    />
  );
}

/** The 24 hours of the day: night, day, sunrise and sunset, with the time as a slider. */
export function DaySlider({ config }: { config: StudioControlDescriptor }) {
  const sun = useDispatcher().component as unknown as SunComponent;
  const { onChange } = useInput({ source: config.value, onChange: config.onChange });
  const [dragged, setDragged] = useState<number | null>(null);
  const latest = useRef(0);

  // While playing the clock runs in the engine only.
  const time = useLiveValue(() => dragged ?? sun.time, 100);
  const playing = useLiveValue(() => sun.playing);
  const place = useLiveValue(() => getCurrentSpace()?.components.byType("geo-reference")[0]?.reference);
  const zone = getCurrentSpace()?.components.byType("geo-reference")[0]?.timeZone;
  const { date } = sun;

  const times = useMemo(() => {
    if (!place) return null;
    try {
      return sunTimes(date, place.lat, place.lon, zone);
    } catch {
      return null; // a date or time zone the engine can't read
    }
  }, [place, date, zone]);

  if (!place) {
    return (
      <p className="text-[12px] leading-[17px] text-studio-warn">
        The sun needs to know where this world is. Add "Real coordinates" first.
      </p>
    );
  }

  const position = times && sunPosition(zonedTime(date, time, zone), place.lat, place.lon);
  const { sunrise = null, sunset = null } = times ?? {};
  const percent = (hours: number) => (hours / 24) * 100;

  const change = (hours: number, isProgress: boolean) => {
    latest.current = hours;
    setDragged(isProgress ? hours : null);
    onChange(hours, isProgress);
  };
  const finish = () => {
    if (dragged != null) change(latest.current, false);
  };

  const togglePlay = () => {
    // stopping keeps the moment on screen
    const hours = Math.round(sun.time * 60) / 60;
    getOrCreateEditor(sun)?.dispatchDataChange(playing ? { playing: false, time: hours } : { playing: true });
  };

  const night = "var(--color-studio-field)";
  const day = "#8a6a2c";
  let track = night;
  if (sunrise != null && sunset != null && sunrise < sunset) {
    const [from, to] = [percent(sunrise), percent(sunset)];
    track = `linear-gradient(to right, ${night} ${from - 2}%, ${day} ${from + 2}%, ${day} ${to - 2}%, ${night} ${to + 2}%)`;
  } else if (times && sunrise == null && sunset == null && times.noonElevation > 0) {
    track = day;
  }

  const marks = [
    { hours: sunrise, name: "Sunrise" },
    { hours: sunset, name: "Sunset" },
  ].filter((it) => it.hours != null);

  return (
    <div className="space-y-1.5 tabular-nums">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="studio-tool studio-tool-small"
          title={playing ? "Stop the clock" : "Let the day run"}
          aria-label={playing ? "Stop the clock" : "Let the day run"}
          aria-pressed={playing}
          onClick={togglePlay}
        >
          <Icon id={playing ? "stop" : "play"} size={16} />
        </button>
        <span className="text-[15px] font-semibold leading-[20px] text-studio-text">{clock(time)}</span>
        <span className="ml-auto truncate text-[11px] text-studio-faint">{zone}</span>
      </div>

      <div className="relative h-6 overflow-hidden rounded-studio border border-studio-line focus-within:border-studio-accent" style={{ background: track }}>
        {marks.map((mark) => (
          <span
            key={mark.name}
            aria-hidden="true"
            className="absolute top-0 h-full w-px bg-studio-orange"
            style={{ left: `${percent(mark.hours)}%` }}
          />
        ))}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 h-[calc(100%-4px)] w-[3px] -translate-x-1/2 rounded bg-studio-text"
          style={{ left: `${percent(time)}%` }}
        />
        <input
          type="range"
          data-noundo={true}
          aria-label="Time of day"
          aria-valuetext={clock(time)}
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"
          min={0}
          max={23.984}
          step={1 / 60}
          value={time}
          onChange={(e) => change(Number(e.target.value), true)}
          onPointerUp={finish}
          onKeyUp={finish}
          onBlur={finish}
        />
      </div>

      <div className="flex justify-between text-[11px] leading-[14px] text-studio-muted">
        {marks.length === 0 ? (
          <span>{times?.noonElevation > 0 ? "The sun does not set on this day." : "The sun does not rise on this day."}</span>
        ) : (
          marks.map((mark) => (
            <button
              key={mark.name}
              type="button"
              className="rounded-studio-sm underline-offset-2 hover:text-studio-text hover:underline"
              title={`Go to ${mark.name.toLowerCase()}`}
              onClick={() => change(Math.round(mark.hours * 60) / 60, false)}
            >
              {mark.name} <span className="text-studio-text">{clock(mark.hours)}</span>
            </button>
          ))
        )}
      </div>

      {position && (
        <p className="text-[11px] leading-[14px] text-studio-muted">
          {Math.abs(position.elevation) < 1
            ? "The sun is on the horizon"
            : position.elevation > 0
              ? `Sun ${Math.round(position.elevation)}° high, in the ${DIRECTIONS[Math.round(position.azimuth / 45) % 8]}`
              : `Night: sun ${Math.round(-position.elevation)}° under the horizon`}
        </p>
      )}
    </div>
  );
}
