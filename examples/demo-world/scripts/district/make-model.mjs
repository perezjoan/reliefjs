// Step 2: the raw model of step 1 -> buildings.glb, ground.glb, trees.glb, collision.glb and heights.json.
//   node make-model.mjs --raw raw --out ../../public/worlds/district
//   --swap "wall-brick-5=wall-brick-1,..." draws one facade picture in place of another (they are all generic).
// The model is stretched by about half a percent so that its metres are true metres (see trueScale in util.mjs).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { args, trueScale } from "./util.mjs";

const a = args({ raw: "raw", out: "../../public/worlds/district", cell: 2, timezone: "Europe/Paris", swap: "" });
const from = createRequire(new URL("../../../../packages/tools/package.json", import.meta.url)); // the libraries of packages/tools
const load = (name) => import(pathToFileURL(from.resolve(name)).href);
const { Document, NodeIO } = await load("@gltf-transform/core");
const { ALL_EXTENSIONS, KHRDracoMeshCompression, EXTTextureWebP } = await load("@gltf-transform/extensions");
const { weld, simplify, prune, dedup } = await load("@gltf-transform/functions");
const { MeshoptSimplifier } = await load("meshoptimizer");
const draco = from("draco3dgltf"), sharp = from("sharp");
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "draco3d.encoder": await draco.createEncoderModule(), "draco3d.decoder": await draco.createDecoderModule() });

const raw = (name) => path.join(a.raw, name);
const out = (name) => path.join(a.out, name);
fs.mkdirSync(a.out, { recursive: true });
const meta = JSON.parse(fs.readFileSync(raw("meta.json")));
const k = trueScale(meta.origin.lat, meta.origin_alt_m ?? 0);
// what the scene script needs to know: where (0, 0, 0) is on Earth (altitude above the French levelling datum, NGF-IGN69)
fs.writeFileSync(out("place.json"), JSON.stringify({ lat: meta.origin.lat, lon: meta.origin.lon, altitude: meta.origin_alt_m ?? 0, timeZone: a.timezone, radius_m: meta.radius_m, extracted: meta.extracted, credit: meta.attribution }, null, 2) + "\n");
const half = [meta.ground_extent_m * k.x, meta.ground_extent_m * k.z];
console.log("scale", k, "half size", half);

// ---- read: one list of { name, material, pos, uv, normal, index } in true metres
const source = await io.read(raw("model.glb"));
const parts = source.getRoot().listNodes().filter((n) => n.getMesh()).flatMap((n) => n.getMesh().listPrimitives().map((p) => {
  const pos = Float32Array.from(p.getAttribute("POSITION").getArray());
  for (let i = 0; i < pos.length; i += 3) { // streets run a few metres past the ground: pulled back to its edge
    pos[i] = Math.max(-half[0], Math.min(half[0], pos[i] * k.x));
    pos[i + 2] = Math.max(-half[1], Math.min(half[1], pos[i + 2] * k.z));
  }
  const index = p.getIndices() ? Uint32Array.from(p.getIndices().getArray()) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
  return { name: n.getName(), material: p.getMaterial(), pos, uv: p.getAttribute("TEXCOORD_0").getArray(), normal: p.getAttribute("NORMAL").getArray(), index };
}));
for (const [old, now] of a.swap.split(",").filter(Boolean).map((v) => v.split("="))) {
  const other = parts.find((p) => p.material.getName() === now)?.material;
  if (other) for (const p of parts) if (p.material.getName() === old) p.material = other;
}
const pick = (...names) => parts.filter((p) => names.includes(p.name));

// ---- heights: the highest surface over every cell centre
const cell = Number(a.cell), nx = Math.floor((2 * half[0]) / cell), nz = Math.floor((2 * half[1]) / cell);
const x0 = -((nx - 1) * cell) / 2, z0 = -((nz - 1) * cell) / 2;
function rasterise(list, grid) {
  for (const { pos, index } of list) for (let t = 0; t < index.length; t += 3) {
    const [i, j, l] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const ax = pos[i], ay = pos[i + 1], az = pos[i + 2], bx = pos[j], by = pos[j + 1], bz = pos[j + 2], cx = pos[l], cy = pos[l + 1], cz = pos[l + 2];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue; // a wall
    const u0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / cell)), u1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / cell));
    const v0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - z0) / cell)), v1 = Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) - z0) / cell));
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
      const x = x0 + u * cell, z = z0 + v * cell;
      const w1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w3 = 1 - w1 - w2;
      if (w1 < -1e-6 || w2 < -1e-6 || w3 < -1e-6) continue;
      const y = w1 * ay + w2 * by + w3 * cy, q = v * nx + u;
      if (y > grid[q]) grid[q] = y;
    }
  }
  return grid;
}
const streets = pick("roads", "sidewalks", "railways");
const terrain = pick("terrain");
const ground = rasterise([...terrain, ...streets], new Float64Array(nx * nz).fill(-Infinity));
const groundAt = (x, z) => ground[Math.max(0, Math.min(nz - 1, Math.round((z - z0) / cell))) * nx + Math.max(0, Math.min(nx - 1, Math.round((x - x0) / cell)))];

// ---- trees: at the spots and heights of the export, with rounder crowns than the site's light ones
const spots = JSON.parse(fs.readFileSync(raw("place.geojson"))).features.filter((f) => f.properties.layer === "tree").map((f) => {
  const [lon, lat] = f.geometry.coordinates; // OpenGeoWorld's own metres, then true ones
  return { x: (lon - meta.origin.lon) * 111320 * Math.cos((meta.origin.lat * Math.PI) / 180) * k.x, z: -(lat - meta.origin.lat) * 110574 * k.z, h: f.properties.height_m, conifer: f.properties.kind === "conifer" };
}).filter((t) => Math.abs(t.x) < half[0] - 1 && Math.abs(t.z) < half[1] - 1);
const sphere = (() => { // an icosahedron cut once: 42 points, 80 triangles
  const g = (1 + Math.sqrt(5)) / 2, p = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((v) => v.map((c) => c / Math.hypot(1, g)));
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], mid = new Map(), out = [];
  const middle = (i, j) => { const key = i < j ? `${i},${j}` : `${j},${i}`; if (!mid.has(key)) { const m = p[i].map((c, n) => c + p[j][n]), l = Math.hypot(...m); mid.set(key, p.push(m.map((c) => c / l)) - 1); } return mid.get(key); };
  for (const [i, j, l] of f) { const [u, v, w] = [middle(i, j), middle(j, l), middle(l, i)]; out.push([i, u, w], [u, j, v], [w, v, l], [u, v, w]); }
  return { p, f: out };
})();
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const crowns = { pos: [], normal: [], uv: [], index: [] }, stems = { pos: [], normal: [], uv: [], index: [] };
for (const t of spots) {
  const y = groundAt(t.x, t.z), stem = t.h * (t.conifer ? 0.2 : 0.36), r = Math.max(0.1, t.h * 0.016), base = stems.pos.length / 3, turn = rand() * 6.28;
  for (let i = 0; i <= 6; i++) for (const [dy, w] of [[-0.3, 1.25], [stem + t.h * 0.15, 0.6]]) { const q = (i / 6) * 2 * Math.PI, c = Math.cos(q), n = Math.sin(q); stems.pos.push(t.x + c * r * w, y + dy, t.z + n * r * w); stems.normal.push(c, 0, n); stems.uv.push(0, 0); }
  for (let i = 0; i < 6; i++) { const b = base + i * 2; stems.index.push(b, b + 1, b + 3, b, b + 3, b + 2); }
  const wide = t.h * 0.3, tall = t.h - stem, blobs = t.conifer // [away from the stem, up, half width, half height]
    ? [[0, stem + tall * 0.28, t.h * 0.17, tall * 0.3], [0, stem + tall * 0.62, t.h * 0.11, tall * 0.38]]
    : [[0, stem + tall * 0.6, wide * 0.8, tall * 0.4], ...Array.from({ length: t.h > 9 ? 3 : 2 }, () => [wide * 0.45, stem + tall * (0.33 + rand() * 0.18), wide * 0.68, tall * 0.33])];
  blobs.forEach(([away, up, w, hh], i) => {
    const q = turn + (i * 2 * Math.PI) / Math.max(1, blobs.length - 1), cx = t.x + Math.cos(q) * away, cz = t.z + Math.sin(q) * away;
    const corners = sphere.p.map(([px, py, pz]) => {
      const s = 0.84 + rand() * 0.3, n = [px / w, py / hh, pz / w], l = Math.hypot(...n);
      return { at: [cx + px * w * s, y + up + py * hh * s, cz + pz * w * s], n: n.map((c) => c / l) };
    });
    for (const face of sphere.f) { // the leaves are laid on every triangle from the side it faces most, one picture every 3 m
      const f = face.map((n) => corners[n]), sum = [0, 1, 2].map((c) => Math.abs(f[0].n[c] + f[1].n[c] + f[2].n[c])), axis = sum.indexOf(Math.max(...sum)), [u, v] = [[2, 1], [0, 2], [0, 1]][axis];
      for (const { at, n } of f) { crowns.index.push(crowns.pos.length / 3); crowns.pos.push(...at); crowns.normal.push(...n); crowns.uv.push(at[u] / 3, at[v] / 3); }
    }
  });
}
const bark = source.createMaterial("bark").setBaseColorFactor([0.13, 0.095, 0.07, 1]).setRoughnessFactor(1).setMetallicFactor(0);
const leaf = source.createMaterial("leaves").setRoughnessFactor(1).setMetallicFactor(0).setBaseColorTexture(source.createTexture("leaves"));
const trees = [["crowns", leaf, crowns], ["stems", bark, stems]].map(([name, material, g]) => ({ name, material, pos: Float32Array.from(g.pos), normal: g.normal, uv: g.uv, index: Uint32Array.from(g.index) }));
/** Leaves: many small strokes in a few greens, repeating on all sides. */
const leaves = async () => {
  const greens = ["#33511f", "#3f6326", "#4d742d", "#5d8436", "#2b471c", "#6d9142"], n = 512;
  let d = "";
  for (let i = 0; i < 2600; i++) {
    const x = rand() * n, y = rand() * n, r = 5 + rand() * 9, q = rand() * 180, c = greens[Math.floor(rand() * greens.length)];
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) if (x + dx > -20 && x + dx < n + 20 && y + dy > -20 && y + dy < n + 20) d += `<ellipse cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.5).toFixed(1)}" fill="${c}" transform="rotate(${q.toFixed(0)} ${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)})"/>`;
  }
  return new Uint8Array(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}"><rect width="${n}" height="${n}" fill="#3a5a24"/>${d}</svg>`)).webp({ quality: 70 }).toBuffer());
};

const top = rasterise(pick("roofs"), Float64Array.from(ground));
const topTrees = rasterise(trees, Float64Array.from(top));
if (ground.some((v) => v === -Infinity)) throw new Error("holes in the ground");
const cm = (g) => Array.from(g, (v) => Math.round(v * 100));
fs.writeFileSync(out("heights.json"), JSON.stringify({ cell, x0, z0, nx, nz, ground: cm(ground), top: cm(top), topTrees: cm(topTrees) }));

// ---- pictures
const picture = async (texture, size, quality, { mask, lift, saturation } = {}) => {
  let s = sharp(Buffer.from(texture.getImage())).resize(size, size, { fit: "inside", withoutEnlargement: true });
  if (saturation) s = s.modulate({ saturation });
  if (lift) { // the photo has its own shadows: made lighter, since the sun of the world draws its own
    const { data, info } = await s.removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 3) { // the darker, the more
      const v = Math.max(data[i], data[i + 1], data[i + 2], 1) / 255, up = v ** lift / v;
      for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, data[i + c] * up);
    }
    s = sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
  }
  if (mask) s = sharp(await s.composite([{ input: Buffer.from(mask), blend: "dest-in" }]).flatten({ background: "#8b8f94" }).png().toBuffer());
  return new Uint8Array(await s.webp({ quality, effort: 6 }).toBuffer());
};
/** Only the triangles of these parts stay in the photo, the rest is one plain colour (a much smaller picture). */
const uvMask = (list, size) => {
  let d = "";
  for (const { uv, index } of list) for (let t = 0; t < index.length; t += 3) d += "M" + [0, 1, 2].map((q) => `${(uv[index[t + q] * 2] * size).toFixed(1)} ${(uv[index[t + q] * 2 + 1] * size).toFixed(1)}`).join("L") + "Z";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><path d="${d}" stroke="#fff" stroke-width="4" fill="#fff"/></svg>`;
};

// ---- write
async function write(name, list, pictureOf) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(name), materials = new Map();
  for (const p of list) {
    if (!materials.has(p.material)) {
      const m = p.material, made = doc.createMaterial(m.getName()).setBaseColorFactor(m.getBaseColorFactor()).setMetallicFactor(0).setRoughnessFactor(m.getRoughnessFactor()).setAlphaMode(m.getAlphaMode()).setAlphaCutoff(m.getAlphaCutoff());
      const t = m.getBaseColorTexture();
      if (t) made.setBaseColorTexture(doc.createTexture(m.getName()).setMimeType("image/webp").setImage(await pictureOf(m, t)));
      materials.set(m, made);
    }
    const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const prim = doc.createPrimitive().setAttribute("POSITION", acc("VEC3", p.pos)).setAttribute("NORMAL", acc("VEC3", Float32Array.from(p.normal))).setIndices(acc("SCALAR", p.index)).setMaterial(materials.get(p.material));
    if (p.material.getBaseColorTexture()) prim.setAttribute("TEXCOORD_0", acc("VEC2", Float32Array.from(p.uv)));
    const label = `${p.name}-${p.material.getName()}`;
    scene.addChild(doc.createNode(label).setMesh(doc.createMesh(label).addPrimitive(prim)));
  }
  await doc.transform(dedup(), weld(), prune());
  doc.createExtension(EXTTextureWebP).setRequired(true);
  await save(name, doc, 16);
}
async function save(name, doc, bits) {
  for (const p of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) // Draco wants an index on every part
    if (!p.getIndices()) p.setIndices(doc.createAccessor().setType("SCALAR").setArray(Uint32Array.from({ length: p.getAttribute("POSITION").getCount() }, (_, i) => i)).setBuffer(doc.getRoot().listBuffers()[0]));
  doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, quantizationBits: { POSITION: bits, NORMAL: 10, TEX_COORD: 14 } });
  const bytes = await io.writeBinary(doc);
  fs.writeFileSync(out(name), bytes);
  const tris = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
  console.log(name, (bytes.length / 1048576).toFixed(2), "MB", tris, "triangles");
}
const roofs = pick("roofs");
await write("buildings.glb", [...pick("walls"), ...roofs], (m, t) => (m.getName() === "ortho" ? picture(t, 3072, 72, { mask: uvMask(roofs, 3072), lift: 0.8 }) : picture(t, 512, 72, { saturation: /^wall/.test(m.getName()) ? 0.7 : 1 })));

// The ground is a cut-out: a plain band around it closes its side.
const band = { pos: [], normal: [], uv: [], index: [] }, edge = [];
const ring = new Map(); // edge vertices of the terrain grid
for (const { pos } of terrain) for (let i = 0; i < pos.length; i += 3) if (Math.abs(Math.abs(pos[i]) - half[0]) < 0.01 || Math.abs(Math.abs(pos[i + 2]) - half[1]) < 0.01) ring.set(`${pos[i].toFixed(2)},${pos[i + 2].toFixed(2)}`, [pos[i], pos[i + 1], pos[i + 2]]);
for (const [axis, sign] of [[2, -1], [0, 1], [2, 1], [0, -1]]) {
  const side = [...ring.values()].filter((p) => Math.abs(p[axis] - sign * half[axis / 2]) < 0.01).sort((p, q) => (p[2 - axis] - q[2 - axis]) * sign * (axis ? 1 : -1));
  for (let i = 0; i + 1 < side.length; i++) edge.push([side[i], side[i + 1], axis ? [0, 0, sign] : [sign, 0, 0]]);
}
const low = Math.min(...[...ring.values()].map((p) => p[1])) - 8;
for (const [p, q, n] of edge) {
  const b = band.pos.length / 3;
  band.pos.push(...p, ...q, q[0], low, q[2], p[0], low, p[2]);
  for (let i = 0; i < 4; i++) { band.normal.push(...n); band.uv.push(0, 0); }
  const cross = (q[0] - p[0]) * n[2] - (q[2] - p[2]) * n[0]; // which way round faces out
  band.index.push(...(cross > 0 ? [b, b + 3, b + 2, b, b + 2, b + 1] : [b, b + 2, b + 3, b, b + 1, b + 2]));
}
const stone = source.createMaterial("edge").setBaseColorFactor([0.42, 0.4, 0.37, 1]).setRoughnessFactor(1).setMetallicFactor(0);
await write("ground.glb", [...terrain, ...pick("quays"), ...streets, { name: "edge", material: stone, pos: Float32Array.from(band.pos), normal: band.normal, uv: band.uv, index: Uint32Array.from(band.index) }],
  (m, t) => (m.getName() === "ortho" ? picture(t, 4096, 74, { lift: 0.65 }) : picture(t, 256, 70)));
await write("trees.glb", trees, leaves);

// ---- collision: the walls and roofs as they are, one simple ground, tree trunks, and a wall around the place
const solid = new Document(), buf = solid.createBuffer(), stage = solid.createScene();
const plain = solid.createMaterial("collision");
const shape = (name, pos, index) => {
  const prim = solid.createPrimitive().setAttribute("POSITION", solid.createAccessor().setType("VEC3").setArray(Float32Array.from(pos)).setBuffer(buf)).setIndices(solid.createAccessor().setType("SCALAR").setArray(Uint32Array.from(index)).setBuffer(buf)).setMaterial(plain);
  stage.addChild(solid.createNode(name).setMesh(solid.createMesh(name).addPrimitive(prim)));
  return prim;
};
const merge = (list) => { const pos = [], index = []; for (const p of list) { const b = pos.length / 3; for (const v of p.pos) pos.push(v); for (const v of p.index) index.push(v + b); } return [pos, index]; };
// ground: a grid laid on what the feet touch (street or terrain, whichever is higher); its rim reaches the very edge
const g = { pos: [], index: [] };
for (let v = 0; v < nz; v++) for (let u = 0; u < nx; u++) g.pos.push(u === 0 ? -half[0] : u === nx - 1 ? half[0] : x0 + u * cell, ground[v * nx + u], v === 0 ? -half[1] : v === nz - 1 ? half[1] : z0 + v * cell);
for (let v = 0; v + 1 < nz; v++) for (let u = 0; u + 1 < nx; u++) { const q = v * nx + u; g.index.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1); }
shape("ground", g.pos, g.index);
await solid.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: 0.05 / (2 * half[0]), lockBorder: true }));
shape("buildings", ...merge([...pick("walls"), ...roofs]));
const trunks = { pos: [], index: [] };
for (const { x, z, h } of spots) {
  const y = groundAt(x, z), r = Math.max(0.15, h * 0.02), b = trunks.pos.length / 3;
  for (const dy of [-0.5, 3]) for (const [dx, dz] of [[-r, -r], [r, -r], [r, r], [-r, r]]) trunks.pos.push(x + dx, y + dy, z + dz);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; trunks.index.push(b + i, b + 4 + i, b + 4 + j, b + i, b + 4 + j, b + j); }
}
shape("trunks", trunks.pos, trunks.index);
{ // the wall around, 1 m inside the edge
  const [w, d] = [half[0] - 1, half[1] - 1], pos = [], index = [];
  for (const y of [low, 80]) for (const [x, z] of [[-w, -d], [w, -d], [w, d], [-w, d]]) pos.push(x, y, z);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; index.push(i, 4 + j, 4 + i, i, j, 4 + j); }
  shape("boundary", pos, index);
}
await solid.transform(weld(), prune());
await save("collision.glb", solid, 16);
