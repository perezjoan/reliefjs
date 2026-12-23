// Step 4: do the files fit together? Compares the finished models, layers and heights, with the engine's own geo-reference.
//   npx tsx check.mts ../../public/worlds/district      (tsx comes with packages/tools)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import * as geoReference from "../../../../packages/engine/src/geo/geo-reference";
import * as heightsFile from "../../../../packages/engine/src/geo/heights";

const { GeoReference } = (geoReference as any).default ?? geoReference, { Heights } = (heightsFile as any).default ?? heightsFile;
const dir = process.argv[2] ?? "../../public/worlds/district";
const from = createRequire(path.resolve(import.meta.dirname, "../../../../packages/tools/package.json"));
const load = (n: string) => import(pathToFileURL(from.resolve(n)).href);
const { NodeIO } = await load("@gltf-transform/core"), { ALL_EXTENSIONS } = await load("@gltf-transform/extensions");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "draco3d.decoder": await from("draco3dgltf").createDecoderModule() });
const json = (n: string) => JSON.parse(fs.readFileSync(path.join(dir, n), "utf8"));
const place = json("place.json"), geo = new GeoReference(place), heights = new Heights(json("heights.json"));
const triangles = async (file: string, wanted: RegExp) => {
  const out: number[][][] = [];
  for (const node of (await io.read(path.join(dir, file))).getRoot().listNodes()) if (node.getMesh() && wanted.test(node.getName())) for (const p of node.getMesh().listPrimitives()) {
    const pos = p.getAttribute("POSITION"), ix = p.getIndices(), at = (i: number) => pos.getElement(ix.getScalar(i), []);
    for (let t = 0; t < ix.getCount(); t += 3) out.push([at(t), at(t + 1), at(t + 2)]);
  }
  return out;
};
const stats = (name: string, list: number[], unit = "m") => { const s = [...list].sort((a, b) => a - b), q = (p: number) => s[Math.floor(p * (s.length - 1))].toFixed(3); console.log(`${name}: ${s.length} checked, median ${q(0.5)}, 95 % under ${q(0.95)}, worst ${q(1)} ${unit}`); return s.at(-1)!; };
const toSegment = (x: number, z: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[2] - t * dz); };
const over = (x: number, z: number, list: number[][][]) => { let y = -Infinity; for (const [a, b, c] of list) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, u * a[1] + v * b[1] + (1 - u - v) * c[1]); } return y; };

const walls = await triangles("buildings.glb", /^walls/), roofs = await triangles("buildings.glb", /^roofs/), ground = await triangles("ground.glb", /^(terrain|roads|sidewalks)/), solid = await triangles("collision.glb", /ground/);
const buildings = json("layers/buildings.geojson").features;
const all: number[] = [], edge: number[] = [], heightGap: number[] = [], baseGap: number[] = [];
for (const f of buildings) for (const ring of f.geometry.coordinates) for (const [lon, lat] of ring) {
  const p = geo.toLocal(lon, lat), d = Math.min(...walls.map((t) => Math.min(toSegment(p.x, p.z, t[0], t[1]), toSegment(p.x, p.z, t[1], t[2]))));
  all.push(d); if (Math.hypot(p.x, p.z) > 180) edge.push(d);
}
stats("outline corners to the model's walls", all);
stats("  the same, more than 180 m from the middle", edge);
// height: the lowest roof point over the outline's first edges is the gutter
for (const f of buildings) if (f.properties.height_m) {
  const ring = f.geometry.coordinates[0].slice(0, -1).map(([lon, lat]: number[]) => geo.toLocal(lon, lat)), c = ring.reduce((s: any, p: any) => ({ x: s.x + p.x / ring.length, z: s.z + p.z / ring.length }), { x: 0, z: 0 });
  const tops = walls.flat().filter((v) => ring.some((p: any) => Math.hypot(p.x - v[0], p.z - v[2]) < 0.05)).map((v) => v[1]), want = f.properties.ground_alt_m - geo.altitude + f.properties.height_m;
  if (tops.length) heightGap.push(Math.min(...tops.map((y) => Math.abs(y - want))));
  const g = heights.groundAt(c.x, c.z); if (g !== null) baseGap.push(Math.abs(g + geo.altitude - f.properties.ground_alt_m));
}
stats("ground_alt_m + height_m to the top of a wall there", heightGap);
stats("ground_alt_m to the ground raster in the middle of the building (slopes differ)", baseGap);
const gridGround: number[] = [], gridTop: number[] = [], feet: number[] = [];
for (let i = 0; i < 1500; i++) {
  const u = Math.floor(((i * 7919) % 10007) / 10007 * heights.nx), v = Math.floor(((i * 6101) % 9973) / 9973 * heights.nz), x = heights.x0 + u * heights.cell, z = heights.z0 + v * heights.cell, q = v * heights.nx + u;
  const g = over(x, z, ground), r = over(x, z, roofs);
  gridGround.push(Math.abs(g - heights.ground[q])); gridTop.push(Math.abs(Math.max(g, r) - heights.top[q])); feet.push(Math.abs(over(x, z, solid) - g));
}
stats("ground raster to the ground model", gridGround);
stats("top raster to the roofs", gridTop);
stats("walking surface to the visible ground", feet);
