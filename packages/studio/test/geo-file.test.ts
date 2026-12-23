import { describe, expect, it } from "vitest";
import { distanceKm, guessTimeZone, isGeoFile, readGeoFile, suggestLayer } from "../src/utils/geo-file";
import { getMimeType, isDataMime, isUploadable } from "../src/utils/mime-utils";

const point = (coordinates: number[], properties = {}) => ({
  type: "Feature",
  geometry: { type: "Point", coordinates },
  properties,
});
const collection = (features: unknown[], more = {}) => JSON.stringify({ type: "FeatureCollection", ...more, features });

describe("dropped data files", () => {
  it("knows its file types", () => {
    expect(["a.geojson", "a.JSON", "b.x.csv"].every(isGeoFile)).toBe(true);
    expect(["a.glb", "csv", "a.png"].some(isGeoFile)).toBe(false);
    for (const name of ["a.geojson", "a.json", "a.csv"]) {
      expect(isDataMime(getMimeType(name))).toBe(true);
      expect(isUploadable(getMimeType(name))).toBe(true);
    }
  });

  it("finds the middle and the columns of a GeoJSON file", () => {
    const info = readGeoFile(collection([point([2.36, 48.85], { name: "A", height: 10 }), point([2.38, 48.87], { name: "B", height: 20 })]));
    expect(info.lon).toBeCloseTo(2.37);
    expect(info.lat).toBeCloseTo(48.86);
    expect(suggestLayer(info, "my trees.geojson")).toMatchObject({
      name: "my trees",
      property: "height",
      method: "quantile",
      labelProperty: "name",
    });
  });

  it.each([
    ["lon,lat"],
    ["lng,latitude"],
    ["Longitude,LAT"],
    ["x,y"],
  ])("reads a CSV with columns %s", (head) => {
    const info = readGeoFile(`id,${head},kind\n1,2.36,48.85,oak\n2,2.38,48.87,plane\n`);
    expect(info.lat).toBeCloseTo(48.86);
    // ids and coordinates are no colour; the words are
    expect(suggestLayer(info, "t.csv")).toMatchObject({ property: "kind", method: "category", ramp: "categories" });
  });

  it("reads a CSV with semicolons and decimal commas", () => {
    const info = readGeoFile("lon;lat;v\n2,36;48,85;1\n2,38;48,87;3\n");
    expect(info.lon).toBeCloseTo(2.37);
  });

  it("explains projected coordinates", () => {
    expect(() => readGeoFile(collection([point([652000, 6862000])]))).toThrow(/WGS84/);
    // small numbers, but the file itself names another system
    const crs = { crs: { type: "name", properties: { name: "urn:ogc:def:crs:EPSG::2154" } } };
    expect(() => readGeoFile(collection([point([12, 40])], crs))).toThrow(/EPSG:2154/);
    const wgs = { crs: { type: "name", properties: { name: "urn:ogc:def:crs:OGC:1.3:CRS84" } } };
    expect(readGeoFile(collection([point([12, 40])], wgs)).lat).toBe(40);
  });

  it("explains files without usable content", () => {
    expect(() => readGeoFile("name,height\nA,3\n")).toThrow(/longitude and latitude/i);
    expect(() => readGeoFile('{"a":1}')).toThrow(/GeoJSON/);
    expect(() => readGeoFile("{oops")).toThrow(/not valid JSON/);
    expect(() => readGeoFile("  ")).toThrow(/empty/);
  });
});

describe("a new place", () => {
  it("takes the computer's time zone only where it fits", () => {
    expect(guessTimeZone(2.35, "Europe/Paris")).toBe("Europe/Paris");
    expect(guessTimeZone(100.5, "Asia/Bangkok")).toBe("Asia/Bangkok");
    expect(guessTimeZone(2.35, "Asia/Bangkok")).toBe("UTC");
    expect(guessTimeZone(139.7, "Europe/Paris")).toBe("Etc/GMT-9");
    expect(guessTimeZone(-74, "Europe/Paris")).toBe("Etc/GMT+5");
    expect(guessTimeZone(174.8, "Pacific/Auckland")).toBe("Pacific/Auckland");
  });

  it("measures distances", () => {
    expect(distanceKm({ lat: 48.8566, lon: 2.3522 }, { lat: 45.764, lon: 4.8357 })).toBeCloseTo(392, -1);
  });
});
