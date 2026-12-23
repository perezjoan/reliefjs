// Small helpers shared by the scripts of this folder.
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** --name value pairs over defaults. */
export function args(defaults) {
  const out = { ...defaults };
  const list = process.argv.slice(2);
  for (let i = 0; i < list.length; i += 2) out[list[i].replace(/^--/, "")] = list[i + 1];
  return out;
}

// OpenGeoWorld's flat map: fixed metres per degree around the origin.
const OGW_LAT = 110574, OGW_LON = 111320;
const A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F);

/** Metres per degree on the WGS84 ellipsoid at this latitude and altitude. */
export function metresPerDegree(lat, alt = 0) {
  const p = (lat * Math.PI) / 180, w = 1 - E2 * Math.sin(p) ** 2;
  const M = (A * (1 - E2)) / w ** 1.5, N = A / Math.sqrt(w);
  return { lat: ((M + alt) * Math.PI) / 180, lon: ((N + alt) * Math.cos(p) * Math.PI) / 180 };
}

/** What to multiply the model's x (east) and z (south) by so that metres are true metres. */
export function trueScale(lat, alt = 0) {
  const m = metresPerDegree(lat, alt);
  return { x: m.lon / (OGW_LON * Math.cos((lat * Math.PI) / 180)), z: m.lat / OGW_LAT };
}

/** lon/lat <-> world metres (x east, z south) around an origin. Good to a few millimetres within a kilometre. */
export function frame(lat0, lon0, alt = 0) {
  const m = metresPerDegree(lat0, alt);
  return { toWorld: (lon, lat) => [(lon - lon0) * m.lon, (lat0 - lat) * m.lat], toLonLat: (x, z) => [lon0 + x / m.lon, lat0 - z / m.lat] };
}
