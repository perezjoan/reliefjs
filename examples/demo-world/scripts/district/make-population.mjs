// Step 4: residents around the place, from GHS-POP -> layers/population.geojson (WGS84). Works anywhere on Earth.
// With --raw also street-life.json: where people walk, cars drive and parks are, and how many of each.
//   node make-population.mjs --raw raw --out ../../public/worlds/district
// GHS-POP R2023A, 2025, cells of 3 arc-seconds (about 100 m), European Commission JRC, CC BY 4.0. The world file is
// 12 GB: only the few hundred KB under the place are read. The reader comes from OpenGeoWorld (MIT, Urban Geo Analytics).
import fs from "node:fs";
import path from "node:path";
import { args, frame, trueScale } from "./util.mjs";

const URL_POP = "https://jrc-ghsl.s3.eu-central-1.amazonaws.com/ghs-pop/r2023a/4326/3asec/2025/GHS_POP_E2025_GLOBE_R2023A_4326_3ss_V1_0.tif";
const a = args({ raw: "", out: "../../public/worlds/district" });
const place = JSON.parse(fs.readFileSync(path.join(a.out, "place.json"), "utf8"));
const grid = JSON.parse(fs.readFileSync(path.join(a.out, "heights.json"), "utf8"));
const geo = frame(place.lat, place.lon, place.altitude);

async function bytes(start, length) {
  const r = await fetch(URL_POP, { headers: { Range: `bytes=${start}-${start + length - 1}` }, signal: AbortSignal.timeout(20000) });
  if (r.status !== 206) { await r.body?.cancel(); throw new Error(`GHS-POP: HTTP ${r.status}`); } // never the whole file
  return r.arrayBuffer();
}

// ---- header of the BigTIFF / TIFF
const head = await bytes(0, 16384), dv = new DataView(head), le = dv.getUint16(0) === 0x4949, big = dv.getUint16(2, le) === 43;
const u16 = (o) => dv.getUint16(o, le), u32 = (o) => dv.getUint32(o, le), u64 = (o) => Number(dv.getBigUint64(o, le));
const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8, 16: 8 }, tags = {};
const ifd = big ? u64(8) : u32(4), count = big ? u64(ifd) : u16(ifd);
for (let i = 0; i < count; i++) {
  const o = ifd + (big ? 8 : 2) + i * (big ? 20 : 12), type = u16(o + 2), n = big ? u64(o + 4) : u32(o + 4), size = (SIZE[type] ?? 1) * n;
  const at = size <= (big ? 8 : 4) ? o + (big ? 12 : 8) : big ? u64(o + 12) : u32(o + 8);
  const one = (k) => { const q = at + k * SIZE[type]; return type === 3 ? u16(q) : type === 4 ? u32(q) : type === 16 ? u64(q) : type === 12 ? dv.getFloat64(q, le) : dv.getUint8(q); };
  tags[u16(o)] = { type, at, values: n <= 16 && at + size <= head.byteLength ? Array.from({ length: n }, (_, k) => one(k)) : null };
}
const v = (t) => tags[t]?.values?.[0], W = v(256), tw = v(322), th = v(323), bits = v(258), comp = v(259) ?? 1;
if (!tw || ![1, 8, 32946].includes(comp) || v(339) !== 3 || ![32, 64].includes(bits) || (v(317) ?? 1) !== 1) throw new Error("GHS-POP: unexpected file layout");
const [sx, sy] = tags[33550].values, x0 = tags[33922].values[3], y0 = tags[33922].values[4];

const tiles = new Map();
async function tile(tx, ty) {
  const i = ty * Math.ceil(W / tw) + tx;
  const entry = async (t) => { const w = tags[t].type === 16 ? 8 : 4, d = new DataView(await bytes(tags[t].at + i * w, w)); return w === 8 ? Number(d.getBigUint64(0, le)) : d.getUint32(0, le); };
  const [offset, length] = await Promise.all([entry(324), entry(325)]);
  if (!length) return null; // nobody
  let raw = await bytes(offset, length);
  if (comp !== 1) raw = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
  return new DataView(raw);
}
async function residents(c, r) {
  const key = `${Math.floor(c / tw)}/${Math.floor(r / th)}`;
  if (!tiles.has(key)) tiles.set(key, tile(Math.floor(c / tw), Math.floor(r / th)));
  const d = await tiles.get(key), p = (r % th) * tw + (c % tw);
  const n = d ? (bits === 64 ? d.getFloat64(p * 8, le) : d.getFloat32(p * 4, le)) : 0;
  return Number.isFinite(n) && n > 0 ? n : 0; // negative = no data
}

// ---- the cells whose middle is on the model
const [wx0, wz0, wx1, wz1] = [grid.x0, grid.z0, grid.x0 + grid.cell * (grid.nx - 1), grid.z0 + grid.cell * (grid.nz - 1)];
const nw = geo.toLonLat(wx0, wz0), se = geo.toLonLat(wx1, wz1);
const highest = grid.top.reduce((m, h) => Math.max(m, h ?? 0), 0) / 100; // top is in cm
const show = Math.round((place.altitude + highest + 6) * 10) / 10; // the map hangs over the highest roof
const features = [], r7 = (n) => Math.round(n * 1e7) / 1e7;
for (let r = Math.floor((y0 - nw[1]) / sy); r <= Math.floor((y0 - se[1]) / sy); r++)
  for (let c = Math.floor((nw[0] - x0) / sx); c <= Math.floor((se[0] - x0) / sx); c++) {
    const [w, e, n, s] = [x0 + c * sx, x0 + (c + 1) * sx, y0 - r * sy, y0 - (r + 1) * sy];
    const [mx, mz] = geo.toWorld((w + e) / 2, (n + s) / 2);
    if (mx < wx0 || mx > wx1 || mz < wz0 || mz > wz1) continue;
    const [p, q] = [geo.toWorld(w, n), geo.toWorld(e, s)], km2 = ((q[0] - p[0]) * (q[1] - p[1])) / 1e6, people = await residents(c, r);
    features.push({ type: "Feature", geometry: { type: "Polygon", coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]].map((k) => k.map(r7))] }, properties: {
      residents: Math.round(people * 10) / 10, residents_per_km2: Math.round(people / km2), cell_area_m2: Math.round(km2 * 1e6), year: 2025, map_alt_m: show } });
  }
fs.writeFileSync(path.join(a.out, "layers", "population.geojson"), `{"type":"FeatureCollection","features":[\n${features.map((f) => JSON.stringify(f)).join(",\n")}\n]}\n`);
const all = features.reduce((t, f) => t + f.properties.residents, 0), km2 = features.reduce((t, f) => t + f.properties.cell_area_m2, 0) / 1e6;
const d = features.map((f) => f.properties.residents_per_km2);
console.log(`population.geojson: ${features.length} cells, ${Math.round(all)} residents on ${km2.toFixed(3)} km2 = ${Math.round(all / km2)} per km2 (cells ${Math.min(...d)} to ${Math.max(...d)}), hung at ${show} m`);

// ---- people and cars, counted by OpenGeoWorld from the same residents (see "How many people and cars" in its README):
// here they are only stretched to true metres
if (a.raw) {
  const t = JSON.parse(fs.readFileSync(path.join(a.raw, "traffic.json"), "utf8"));
  if (!t) throw new Error("traffic.json is empty: run extract.mjs again.");
  const k = trueScale(place.lat, place.altitude), r2 = (n) => Math.round(n * 100) / 100, d = t.density;
  const metres = (p) => p.map((n, i) => r2(i % 3 === 0 ? n * k.x : i % 3 === 2 ? n * k.z : n)), end = (e) => e && [r2(e[0] * k.x), r2(e[1] * k.z)];
  const { people, cars, park } = t.counts;
  const file = JSON.stringify({ counts: { people, cars, park }, leftHand: !!t.leftHand, scooters: t.scooters ?? 0,
    walks: t.walks.map((w) => ({ p: metres(w.p), w: w.w })), lanes: t.lanes.map((l) => ({ ...l, p: metres(l.p), a: end(l.a), b: end(l.b) })),
    parkSpots: t.parkSpots && metres(t.parkSpots), parkWeights: t.parkWeights?.map(Math.round) ?? null, density: d && { ...d, v: d.v.map(Math.round) } });
  fs.writeFileSync(path.join(a.out, "street-life.json"), file + "\n");
  console.log(`street-life.json: ${people} walkers on ${t.walks.length} paths, ${cars} cars on ${t.lanes.length} lanes, ${park} in the parks, ${(file.length / 1024).toFixed(0)} KB`);
}
