// Step 3: the tables of step 1 and the heights of step 2 -> layers/buildings.geojson, trees.geojson, streets.geojson and places.csv (WGS84).
//   node make-layers.mjs --raw raw --out ../../public/worlds/district
// A value that is not in the source stays null. What is computed here is described in CREDITS.md.
import fs from "node:fs";
import path from "node:path";
import { args, frame } from "./util.mjs";

const a = args({ raw: "raw", out: "../../public/worlds/district" });
const read = (name) => JSON.parse(fs.readFileSync(path.join(a.raw, name)));
const dir = path.join(a.out, "layers");
fs.mkdirSync(dir, { recursive: true });
const meta = read("meta.json"), place = read("place.geojson").features, table = read("bdtopo.json").features, roofs = read("roofs.json");
const geo = frame(meta.origin.lat, meta.origin.lon, meta.origin_alt_m ?? 0);
const r7 = (v) => Math.round(v * 1e7) / 1e7, r = (v, d = 1) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const collection = (name, features) => {
  const text = `{"type":"FeatureCollection","features":[\n${features.map((f) => JSON.stringify(f)).join(",\n")}\n]}\n`;
  fs.writeFileSync(path.join(dir, name), text);
  console.log(name, features.length, "features", (text.length / 1024).toFixed(0), "KB");
};

// ---- geometry in true metres
const metres = (ringLL) => ringLL.slice(0, -1).map(([lon, lat]) => geo.toWorld(lon, lat));
const area = (g) => Math.abs(g.reduce((s, p, i) => { const q = g[(i + 1) % g.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const length = (g) => g.reduce((s, p, i) => { const q = g[(i + 1) % g.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
const inRing = (x, y, g) => { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > y !== g[j][1] > y && x < ((g[j][0] - g[i][0]) * (y - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) c = !c; return c; };
const within = (x, y, s) => x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3] && inRing(x, y, s.rings[0]) && !s.rings.slice(1).some((h) => inRing(x, y, h));
const toSegment = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
const crossing = (o, d, p, q) => { // distance along a ray (o, unit d) to a segment
  const ex = q[0] - p[0], ey = q[1] - p[1], den = d[0] * ey - d[1] * ex;
  if (Math.abs(den) < 1e-9) return Infinity;
  const t = ((p[0] - o[0]) * ey - (p[1] - o[1]) * ex) / den, u = ((p[0] - o[0]) * d[1] - (p[1] - o[1]) * d[0]) / den;
  return t > 0 && u >= 0 && u <= 1 ? t : Infinity;
};
const solid = (coords) => { const rings = coords.map(metres), xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1]); return { rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], edges: rings.flatMap((g) => g.map((p, i) => [p, g[(i + 1) % g.length]])) }; };

// Every building of the table, also those just outside: they are neighbours of the ones inside.
const polygons = table.flatMap((f) => (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]).map((coordinates, i) => ({ f, i, ...solid(coordinates) })));
const middle = (g) => [g.reduce((s, p) => s + p[0], 0) / g.length, g.reduce((s, p) => s + p[1], 0) / g.length];
const find = (ring) => { // the same outline in the table: the exports round the coordinates
  const c = middle(metres(ring));
  let best = null, near = 0.3;
  for (const p of polygons) { const m = (p.middle ??= middle(p.rings[0])), d = Math.hypot(m[0] - c[0], m[1] - c[1]); if (d < near) [best, near] = [p, d]; }
  return best;
};
const roads = read("roads.json").features.filter((f) => f.properties.position_par_rapport_au_sol === "0" && f.properties.etat_de_l_objet === "En service");
const centreLines = roads.flatMap((f) => f.geometry.coordinates.slice(1).map((c, i) => [geo.toWorld(...f.geometry.coordinates[i]), geo.toWorld(...c)]));

/** Built share of a disc, read on a 2 m grid. */
const cells = new Set(), cellOf = (x, y) => Math.round(x / 2) * 100000 + Math.round(y / 2);
for (const p of polygons) for (let x = Math.ceil(p.box[0] / 2) * 2; x <= p.box[2]; x += 2) for (let y = Math.ceil(p.box[1] / 2) * 2; y <= p.box[3]; y += 2) if (within(x, y, p)) cells.add(cellOf(x, y));
const openShare = (cx, cy, radius) => { let all = 0, built = 0; for (let x = -radius; x <= radius; x += 2) for (let y = -radius; y <= radius; y += 2) if (x * x + y * y <= radius * radius) { all++; if (cells.has(cellOf(cx + x, cy + y))) built++; } return 1 - built / all; };

/** Along the outer walls, every 2 m: does another building touch, and how far is the one across the street? */
function surroundings(me) {
  let touching = 0, count = 0, nearest = Infinity;
  const widths = [], g = me.rings[0], ccw = g.reduce((s, p, i) => { const q = g[(i + 1) % g.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0;
  const close = (reach) => polygons.filter((p) => p !== me && p.box[0] < me.box[2] + reach && p.box[2] > me.box[0] - reach && p.box[1] < me.box[3] + reach && p.box[3] > me.box[1] - reach);
  const near = close(60).flatMap((p) => p.edges);
  for (const [p, q] of g.map((p, i) => [p, g[(i + 1) % g.length]])) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.3) continue;
    const n = ccw ? [(q[1] - p[1]) / len, -(q[0] - p[0]) / len] : [-(q[1] - p[1]) / len, (q[0] - p[0]) / len], steps = Math.max(1, Math.round(len / 2));
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps, x = p[0] + t * (q[0] - p[0]), y = p[1] + t * (q[1] - p[1]);
      let d = Infinity;
      for (const [u, v] of near) d = Math.min(d, toSegment(x, y, u, v));
      count++; nearest = Math.min(nearest, d);
      if (d < 0.5) { touching++; continue; }
      const from = [x + n[0] * 0.05, y + n[1] * 0.05];
      let across = Infinity, street = Infinity;
      for (const [u, v] of near) across = Math.min(across, crossing(from, n, u, v));
      for (const [u, v] of me.edges) across = Math.min(across, crossing(from, n, u, v)); // its own other wing: a courtyard
      if (across > 60) continue;
      for (const [u, v] of centreLines) street = Math.min(street, crossing(from, n, u, v));
      if (street < across) widths.push(across);
    }
  }
  widths.sort((x, y) => x - y);
  return { nearest: nearest < 0.5 ? 0 : nearest, shared: touching / count, street: widths.length >= 3 ? widths[widths.length >> 1] : null };
}

const USAGE = { Résidentiel: "residential", "Commercial et services": "shops and services", Annexe: "annex", Religieux: "religious", Industriel: "industrial", Sportif: "sport", Agricole: "agricultural", Indifférencié: null };
const WALLS = { 1: "stone", 2: "millstone", 3: "concrete", 4: "brick", 5: "blocks", 6: "wood", 9: "other" }, ROOF = { 1: "tiles", 2: "slate", 3: "zinc", 4: "concrete", 9: "other" };
const material = (code, names) => { const list = [...new Set(String(code ?? "").split("").map((c) => names[c]).filter(Boolean))]; return list.length ? list.join(" and ") : null; };
// Names: a building's own name in OpenStreetMap, else its address there (a number mapped inside it or on its front), else a plain number.
let osm = [];
try { osm = read("osm.json").elements; } catch { console.log("no osm.json: no places, names or addresses"); }
const known = [...new Map(osm.filter((e) => e.geometry && e.tags?.building && e.tags.name).map((e) => [e.id, e])).values()].map((e) => ({ name: e.tags.name, ring: e.geometry.slice(0, -1).map((c) => geo.toWorld(c.lon, c.lat)) }));
const addresses = osm.filter((e) => e.tags?.["addr:housenumber"] && e.tags["addr:street"] && (e.lon ?? e.center?.lon) != null).map((e) => ({ at: geo.toWorld(e.lon ?? e.center.lon, e.lat ?? e.center.lat), number: e.tags["addr:housenumber"].split(/[;,]/)[0].trim(), street: e.tags["addr:street"] }));
const addressOf = new Map();
for (const s of addresses) {
  let best = null, near = 4;
  for (const p of polygons) {
    if (s.at[0] < p.box[0] - 4 || s.at[0] > p.box[2] + 4 || s.at[1] < p.box[1] - 4 || s.at[1] > p.box[3] + 4) continue;
    const d = within(...s.at, p) ? 0 : Math.min(...p.edges.map(([u, v]) => toSegment(...s.at, u, v)));
    if (d < near) [best, near] = [p, d];
  }
  if (!best) continue;
  const old = addressOf.get(best);
  if (!old || parseInt(s.number) < parseInt(old.number)) addressOf.set(best, s);
}
const nameOf = (me, c, i) => {
  const own = known.find((k) => inRing(...c, k.ring)), post = addressOf.get(me);
  return own ? [own.name, "building name"] : post ? [`${post.number} ${post.street}`, "address"] : [`Building ${i + 1}`, null];
};
const missing = [];
collection("buildings.geojson", place.filter((f) => f.properties.layer === "building").map((f, i) => {
  const own = find(f.geometry.coordinates[0]), o = f.properties;
  if (!own) missing.push(o);
  const p = own?.f.properties ?? {}, me = own ?? solid(f.geometry.coordinates), s = surroundings(me);
  const footprint = area(me.rings[0]) - me.rings.slice(1).reduce((t, h) => t + area(h), 0), outline = length(me.rings[0]);
  const height = p.hauteur > 0 ? p.hauteur : null, floors = p.nombre_d_etages > 0 ? p.nombre_d_etages : null;
  const [cx, cy] = middle(me.rings[0]);
  const [name, name_from] = nameOf(own, [cx, cy], i);
  return { type: "Feature", geometry: { type: "Polygon", coordinates: f.geometry.coordinates.map((g) => g.map((c) => c.map(r7))) }, properties: {
    id: p.cleabs ? p.cleabs + (own.f.geometry.coordinates.length > 1 && own.f.geometry.type === "MultiPolygon" ? `-${own.i + 1}` : "") : null,
    name, name_from, height_m: height, floors, usage: USAGE[p.usage_1] ?? null, second_usage: USAGE[p.usage_2] ?? null,
    year_built: p.date_d_apparition ? Number(p.date_d_apparition.slice(0, 4)) : null, dwellings: p.nombre_de_logements ?? null,
    walls: material(p.materiaux_des_murs, WALLS), roof: material(p.materiaux_de_la_toiture, ROOF), roof_shape: roofs[p.cleabs]?.shape?.replace(/_/g, " ") ?? null,
    ground_alt_m: r(o.ground_alt_m, 2), footprint_m2: r(footprint), floor_area_m2: floors ? r(footprint * floors, 0) : null, volume_m3: height ? r(footprint * height, 0) : null,
    compactness: r((4 * Math.PI * area(me.rings[0])) / outline ** 2, 2), shared_walls_share: r(s.shared, 2), distance_to_nearest_m: r(s.nearest),
    street_width_m: r(s.street), height_to_width: height && s.street ? r(height / s.street, 2) : null, open_space_share: r(openShare(cx, cy, 50), 2),
  } };
}));
if (missing.length) console.log("not found in the IGN table:", missing.length);

// ---- trees: only the ones mapped in OpenStreetMap (the model has others, planted at random in woods and courtyards)
collection("trees.geojson", place.filter((f) => f.properties.layer === "tree" && f.properties.position_from === "mapped").map((f) => ({
  type: "Feature", geometry: { type: "Point", coordinates: f.geometry.coordinates.map(r7) }, properties: { height_m: r(f.properties.height_m), position_from: "mapped", height_from: "estimated" } })));

// ---- streets, cut at the edge of the model
const half = [geo.toLonLat(-meta.ground_extent_m, meta.ground_extent_m), geo.toLonLat(meta.ground_extent_m, -meta.ground_extent_m)];
const cut = (p, q) => { let t0 = 0, t1 = 1; for (const i of [0, 1]) { const d = q[i] - p[i]; for (const [e, s] of [[half[0][i], 1], [half[1][i], -1]]) { const num = (e - p[i]) * s, den = d * s; if (den === 0) { if (num > 0) return null; } else if (den > 0) t0 = Math.max(t0, num / den); else t1 = Math.min(t1, num / den); } } return t0 < t1 ? [t0, t1].map((t) => [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]) : null; };
const CLASS = { "Route à 1 chaussée": "street", "Route à 2 chaussées": "dual carriageway", "Type autoroutier": "motorway", Bretelle: "slip road", "Rond-point": "roundabout", "Route empierrée": "gravel road", Chemin: "track", Sentier: "footpath", Escalier: "steps", "Bac ou liaison maritime": "ferry" };
/** A point every 4 m at least, so that a street follows the ground it is laid on. */
const dense = (run) => run.flatMap((c, i) => {
  if (!i) return [c.slice(0, 2)];
  const b = run[i - 1], [p, q] = [geo.toWorld(...b), geo.toWorld(...c)], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4);
  return Array.from({ length: n }, (_, k) => [0, 1].map((d) => b[d] + ((c[d] - b[d]) * (k + 1)) / n));
});
const lines = [];
for (const f of roads) {
  const p = f.properties, runs = [];
  for (let i = 1; i < f.geometry.coordinates.length; i++) {
    const c = cut(f.geometry.coordinates[i - 1], f.geometry.coordinates[i]);
    if (!c) continue;
    const last = runs.at(-1)?.at(-1);
    if (last && last[0] === c[0][0] && last[1] === c[0][1]) runs.at(-1).push(c[1]); else runs.push(c);
  }
  for (const run of runs) lines.push({ type: "Feature", geometry: { type: "LineString", coordinates: dense(run).map((c) => c.map(r7)) }, properties: {
    name: p.nom_voie_ban_gauche ?? p.nom_voie_ban_droite ?? null, class: CLASS[p.nature] ?? p.nature ?? null, importance: Number(p.importance) || null,
    width_m: p.largeur_de_chaussee ?? null, lanes: p.nombre_de_voies ?? null, one_way: { "Double sens": false, "Sens direct": true, "Sens inverse": true }[p.sens_de_circulation] ?? null,
    car_access: { Libre: "open", "Restreint aux ayants droit": "residents only", "Physiquement impossible": "none", "A péage": "toll" }[p.acces_vehicule_leger] ?? null } });
}
collection("streets.geojson", lines);

// ---- named places
// top_alt_m: altitude of the roof (or ground) at that spot, so that markers stand on the building and can be seen
const grid = JSON.parse(fs.readFileSync(path.join(a.out, "heights.json")));
const topAt = (lon, lat) => { const [x, z] = geo.toWorld(lon, lat), at = (v, v0, n) => Math.max(0, Math.min(n - 1, Math.round((v - v0) / grid.cell))); return r((meta.origin_alt_m ?? 0) + grid.top[at(z, grid.z0, grid.nz) * grid.nx + at(x, grid.x0, grid.nx)] / 100); };
const quote = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const rows = [];
for (const e of osm) {
  const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon, group = ["shop", "amenity", "tourism", "craft", "leisure", "historic"].find((k) => t[k]);
  if (!t.name || !group || lat == null || !(lon >= half[0][0] && lon <= half[1][0] && lat >= half[0][1] && lat <= half[1][1])) continue;
  rows.push([r7(lon), r7(lat), quote(t.name), group === "amenity" ? "service" : group, t[group] === "yes" ? group : t[group].replace(/_/g, " ").replace(/[;,].*/, ""), topAt(lon, lat)].join(","));
}
rows.sort((x, y) => x.split(",")[2].localeCompare(y.split(",")[2]));
const once = [...new Set(rows)];
fs.writeFileSync(path.join(dir, "places.csv"), ["lon,lat,name,group,kind,top_alt_m", ...once].join("\n") + "\n");
console.log("places.csv", once.length, "rows");
