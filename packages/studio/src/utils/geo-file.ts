import { parseGeoFile, positionsOf, type GeoFeature, type GeoTable } from "@reliefjs/engine/geo/table";
import { getExtension } from "./mime-utils";

/** Files that become a data layer. */
const GEO_EXTENSIONS = new Set(["geojson", "json", "csv", "tsv", "txt"]);

export function isGeoFile(fileName: string): boolean {
  return GEO_EXTENSIONS.has(getExtension(fileName));
}

export interface GeoFileInfo {
  table: GeoTable;
  /** Middle of the data. */
  lat: number;
  lon: number;
}

/** GeoJSON is always longitude and latitude; older files can still name another system. */
function checkDeclaredSystem(text: string) {
  const start = text.slice(0, 4096);
  const name = /"crs"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"/.exec(start)?.[1];
  if (name && !/CRS84|EPSG:{1,2}4326|WGS\s?_?84$/i.test(name)) {
    const code = /EPSG:{1,2}(\d+)/.exec(name)?.[1];
    throw new Error(
      `This file uses projected or other coordinates (${code ? `EPSG:${code}` : name}). ` +
        "Export it again in WGS84 longitude and latitude (EPSG:4326).",
    );
  }
}

/** Reads a dropped file. Throws an error whose message can be shown as it is. */
export function readGeoFile(text: string): GeoFileInfo {
  checkDeclaredSystem(text);

  const table = parseGeoFile(text);
  return { table, ...middleOf(table.features) };
}

/** Where most of the data is: one address at 0,0 must not pull it to the sea. */
function middleOf(features: GeoFeature[]): { lat: number; lon: number } {
  const lats: number[] = [];
  const lons: number[] = [];
  for (const feature of features) {
    let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [lon, lat] of positionsOf(feature)) {
      west = Math.min(west, lon);
      east = Math.max(east, lon);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    }
    lats.push((south + north) / 2);
    lons.push((west + east) / 2);
  }
  const median = (list: number[]) => {
    list.sort((a, b) => a - b);
    const half = list.length >> 1;
    return list.length % 2 ? list[half] : (list[half - 1] + list[half]) / 2;
  };
  // On both sides of the 180° line (Fiji): count the western ones on past 180.
  const near = lons.filter((lon) => Math.abs(lon) > 90).length * 2 > lons.length;
  const both = near && lons.some((lon) => lon > 90) && lons.some((lon) => lon < -90);
  const lon = median(both ? lons.map((it) => (it < 0 ? it + 360 : it)) : lons);
  return { lat: median(lats), lon: lon > 180 ? lon - 360 : lon };
}

/** First look of a new layer: coloured by a column that says something. */
export function suggestLayer({ table }: GeoFileInfo, fileName: string) {
  const idLike = /^(id|fid|gid|objectid|osm_id|code|index)$|_id$/i;
  const place = /^(lon|lng|long|longitude|x|lat|latitude|y|alt|altitude|elevation|z)$/i;
  const usable = table.columns.filter((it) => !idLike.test(it.name) && !place.test(it.name));

  const number = usable.find((it) => it.type === "number" && it.max > it.min);
  const words = usable.find((it) => it.type === "text" && it.values.length > 1 && it.values.length <= 12);
  const column = number ?? words;

  return {
    name: fileName.replace(/\.[^.]+$/, ""),
    property: column?.name ?? "",
    ramp: column === words && column ? "categories" : "viridis",
    method: column === words && column ? "category" : "quantile",
    labelProperty: table.columns.find((it) => /^(name|title|label)$/i.test(it.name))?.name ?? "",
  };
}

/**
 * Time zone for a new place. Without a map of the zones: the computer's own
 * when it fits the longitude, else whole hours from the longitude.
 */
export function guessTimeZone(lon: number, own = Intl.DateTimeFormat().resolvedOptions().timeZone): string {
  const byLongitude = Math.round(lon / 15);
  const winter = new Date(Date.UTC(2026, 0, 1, 12));
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: own, hour: "numeric", hourCycle: "h23", day: "numeric" })
      .formatToParts(winter)
      .find((it) => it.type === "hour").value,
  );
  const day = Number(new Intl.DateTimeFormat("en-US", { timeZone: own, day: "numeric" }).format(winter));
  const offset = hour - 12 + (day === 2 ? 24 : 0);

  if (Math.abs(offset - lon / 15) <= 1.5) return own;
  // the signs of these names are the other way round: Etc/GMT-1 is one hour ahead
  return byLongitude === 0 ? "UTC" : `Etc/GMT${byLongitude > 0 ? "-" : "+"}${Math.abs(byLongitude)}`;
}

/** 48.85561° N, 2.36550° E */
export function formatLatLon({ lat, lon }: { lat: number; lon: number }): string {
  const side = (value: number, plus: string, minus: string) =>
    `${Math.abs(value).toFixed(5)}° ${value < 0 ? minus : plus}`;
  return `${side(lat, "N", "S")}, ${side(lon, "E", "W")}`;
}

/** Kilometres between two places. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
