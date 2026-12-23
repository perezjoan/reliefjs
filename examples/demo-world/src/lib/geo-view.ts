import { Raycaster, Vector2, type Camera, type Vector3 } from "three";
import type { Space } from "@reliefjs/engine";
import type { DataLayerComponent } from "@reliefjs/engine/space/components/data-layer/data-layer-component";
import type { GeoReferenceComponent } from "@reliefjs/engine/space/components/geo-reference/geo-reference-component";
import type { SunComponent } from "@reliefjs/engine/space/components/sun/sun-component";

/** What was clicked: a title and its values. */
export interface Clicked {
  title: string;
  rows: [name: string, value: string][];
}

/** The map side of a world with real coordinates: its layers, its sun, and clicks on them. */
export class GeoView {
  readonly layers: DataLayerComponent[];
  readonly sun: SunComponent | null;
  private raycaster = new Raycaster();

  private constructor(readonly place: GeoReferenceComponent, space: Space) {
    this.layers = space.components.byType("data-layer") as unknown as DataLayerComponent[];
    this.sun = (space.components.byType("sun")[0] as unknown as SunComponent) ?? null;
  }

  /** Null for a world that is nowhere on Earth. */
  static of(space: Space): GeoView | null {
    const place = space.components.byType("geo-reference")[0] as unknown as GeoReferenceComponent | undefined;
    return place ? new GeoView(place, space) : null;
  }

  /** "48.85560° N, 2.36550° E, 36 m" */
  coordinates(position: Vector3): string {
    const { lat, lon, altitude } = this.place.reference.toGeo(position);
    return `${Math.abs(lat).toFixed(5)}° ${lat < 0 ? "S" : "N"}, ${Math.abs(lon).toFixed(5)}° ${lon < 0 ? "W" : "E"}, ${Math.round(altitude)} m`;
  }

  /** The nearest thing under a point of the screen (-1..1), or null. */
  pick(x: number, y: number, camera: Camera): Clicked | null {
    this.raycaster.setFromCamera(new Vector2(x, y), camera);
    const hours = this.sun?.pickHours(this.raycaster) ?? null;
    let best = this.layers.map((l) => ({ l, hit: l.pick(this.raycaster) })).filter((p) => p.hit).sort((a, b) => a.hit!.distance - b.hit!.distance)[0];
    // The hours are painted just in front of the walls: they win when both are there.
    if (hours && (!best || hours.distance < best.hit!.distance + 1))
      return {
        title: hours.kind === "wall" ? "This wall" : "This spot",
        rows: [["Direct sun", `${hours.hours.toFixed(1)} h of ${this.sun!.hoursMap!.dayHours.toFixed(1)} h`], ["Day", this.sun!.hoursMap!.date]],
      };
    if (!best) return null;
    return { title: best.hit!.title, rows: rowsOf(best.hit!.properties, best.hit!.title) };
  }
}

/** Column names and values as people read them. */
export const readable = (name: string) => {
  const text = name.replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

function rowsOf(properties: Record<string, unknown>, title: string): Clicked["rows"] {
  return Object.entries(properties)
    .filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== title && typeof v !== "object")
    .map(([k, v]) => [readable(k), typeof v === "number" && !Number.isInteger(v) ? String(Math.round(v * 100) / 100) : String(v)]);
}
