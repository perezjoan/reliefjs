// Step 1: get a real place out of OpenGeoWorld (https://urbangeoanalytics.com/opengeoworld/, MIT) with your own
// Chrome or Edge, plus the building table (IGN BD TOPO, France) and the named places (OpenStreetMap).
//   node extract.mjs --address "Place des Vosges, Paris" --radius 220 --out raw
//   node extract.mjs --lat 48.8556 --lon 2.3655 --radius 220 --brick "Place des Vosges" --out raw
// Writes model.glb, place.geojson, meta.json, bdtopo.json, traffic.json, roads.json, osm.json and roofs.json into the --out folder.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { args, wait } from "./util.mjs";

const a = args({ radius: 220, out: "raw", port: 9385, site: "https://urbangeoanalytics.com/opengeoworld/" });
const out = path.resolve(a.out);
fs.mkdirSync(out, { recursive: true });
const save = (name, data) => { fs.writeFileSync(path.join(out, name), data); console.log("wrote", name, (data.length / 1024).toFixed(0), "KB"); };
const AGENT = { "User-Agent": "place-extract-script/1.0" };

let lat = Number(a.lat), lon = Number(a.lon);
if (a.address) {
  const [hit] = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(a.address)}`, { headers: AGENT })).json();
  if (!hit) throw new Error(`Nothing found for "${a.address}"`);
  [lat, lon] = [Number(hit.lat), Number(hit.lon)];
}
if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Give --address, or --lat and --lon.");
const radius = Number(a.radius);
console.log("place", lat, lon, "radius", radius, "m");

// ---- the building and street tables, all columns (France only)
const dLat = (radius * 1.3) / 111200, dLon = dLat / Math.cos((lat * Math.PI) / 180);
const box = [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map((v) => v.toFixed(6));
const ign = (table) => fetch(`https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:${table}&OUTPUTFORMAT=application/json&SRSNAME=EPSG:4326&BBOX=${box},urn:ogc:def:crs:EPSG::4326&COUNT=5000`, { headers: AGENT })
  .then((r) => r.json()).catch((e) => (console.log("no IGN table:", e.message), { features: [] }));
const wfs = await ign("batiment");
const roads = await ign("troncon_de_route");
save("roads.json", JSON.stringify(roads));
save("bdtopo.json", JSON.stringify(wfs));

// ---- named places, addresses and roof shapes, from the public Overpass servers
const q = `[out:json][timeout:40];(nwr["name"]["shop"](${box});nwr["name"]["amenity"](${box});nwr["name"]["tourism"](${box});nwr["name"]["historic"](${box});nwr["name"]["leisure"](${box});nwr["name"]["craft"](${box}););out center tags;(way["building"]["roof:shape"](${box});way["building"]["roof:levels"](${box}););out tags geom;(way["building"]["name"](${box}););out tags geom;(nwr["addr:housenumber"]["addr:street"](${box}););out center tags;`;
let osm = null;
for (let round = 0; round < 3 && !osm; round++) for (const url of ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]) {
  try {
    const r = await fetch(url, { method: "POST", headers: { ...AGENT, "Content-Type": "application/x-www-form-urlencoded" }, body: `data=${encodeURIComponent(q)}`, signal: AbortSignal.timeout(50000) });
    const j = r.ok && (await r.json());
    if (j?.elements?.length) { osm = j; break; }
    console.log(url, r.status);
  } catch (e) { console.log(url, e.message); }
}
if (osm) save("osm.json", JSON.stringify(osm)); else console.log("No Overpass server answered: run again for the places.");

// OpenGeoWorld draws a pitched roof when IGN gives the height between gutter and ridge. IGN has none in many towns:
// where OpenStreetMap maps a roof shape, its number of roof storeys (3 m each, one if not mapped) stands in for it.
const inside = (x, y, ring) => ring.reduce((c, a, i) => { const b = ring[(i + ring.length - 1) % ring.length]; return (a.lat > y) !== (b.lat > y) && x < ((b.lon - a.lon) * (y - a.lat)) / (b.lat - a.lat) + a.lon ? !c : c; }, false);
const mapped = (osm?.elements ?? []).filter((e) => e.geometry && (e.tags["roof:shape"] || e.tags["roof:levels"]) && (e.tags["roof:shape"] ?? "x") !== "flat");
const roofs = {};
for (const f of wfs.features) {
  const p = f.properties, ring = (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates[0] : f.geometry.coordinates)[0];
  if (p.altitude_maximale_toit > p.altitude_minimale_toit) continue;
  const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length, cy = ring.reduce((s, q) => s + q[1], 0) / ring.length;
  const hit = mapped.find((e) => inside(cx, cy, e.geometry));
  if (hit) roofs[p.cleabs] = { rise: 3 * Math.max(1, Math.min(3, Number(hit.tags["roof:levels"]) || 1)), shape: hit.tags["roof:shape"] ?? null, osm: hit.id };
}
save("roofs.json", JSON.stringify(roofs, null, 1));

// Facades are generic pictures picked from the wall material. Two hints for the picking (they change no data): stone or
// render where IGN gives no material, and brick along the street named with --brick.
const along = roads.features.filter((f) => a.brick && [f.properties.nom_voie_ban_gauche, f.properties.nom_voie_ban_droite].includes(a.brick)).map((f) => f.geometry.coordinates);
const metresTo = (p, q) => Math.hypot((p[0] - q[0]) * 111320 * Math.cos((lat * Math.PI) / 180), (p[1] - q[1]) * 111200);
const dense = along.flatMap((line) => line.slice(1).flatMap((p, i) => Array.from({ length: 40 }, (_, k) => [0, 1].map((n) => line[i][n] + ((p[n] - line[i][n]) * k) / 40))));
const walls = {};
for (const f of wfs.features) {
  const p = f.properties, ring = (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates[0] : f.geometry.coordinates)[0];
  const front = ring.flatMap((q, i) => (i ? [q, [(q[0] + ring[i - 1][0]) / 2, (q[1] + ring[i - 1][1]) / 2]] : [q]));
  if (front.some((q) => dense.some((d) => metresTo(q, d) < 10))) walls[p.cleabs] = "40";
  else if (!/^[1-6]/.test(p.materiaux_des_murs ?? "")) walls[p.cleabs] = Number(p.cleabs.slice(-2)) % 3 ? "10" : "50";
}

// ---- the 3D model, from the site
const exe = a.chrome ?? ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
if (!exe) throw new Error("Chrome not found: give its path with --chrome.");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "place-extract-"));
const chrome = spawn(exe, ["--headless=new", `--remote-debugging-port=${a.port}`, `--user-data-dir=${profile}`, "--window-size=1280,800", "--no-first-run", "--mute-audio", "about:blank"], { stdio: "ignore" });
try {
  let tab;
  for (let i = 0; i < 60 && !tab; i++) {
    try { tab = (await (await fetch(`http://127.0.0.1:${a.port}/json`)).json()).find((t) => t.type === "page"); } catch { await wait(250); }
  }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); waiting.delete(d.id); };
  const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const r = await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "error in the page");
    return r.result?.result?.value;
  };
  const until = async (test, seconds, what) => {
    const end = Date.now() + seconds * 1000;
    while (!(await run(test).catch(() => false))) { if (Date.now() > end) throw new Error(`Waited too long for ${what}`); await wait(500); }
  };
  await cmd("Page.enable");
  await cmd("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
    const roofs = ${JSON.stringify(roofs)}, walls = ${JSON.stringify(walls)}, get = window.fetch;
    window.fetch = async (...a) => {
      const r = await get(...a);
      if (!/BDTOPO_V3:batiment/.test(String(a[0]))) return r;
      const j = await r.json();
      for (const f of j.features) { const m = roofs[f.properties.cleabs]; if (m) { f.properties.altitude_minimale_toit = 0; f.properties.altitude_maximale_toit = m.rise; }
        f.properties.materiaux_des_murs = walls[f.properties.cleabs] ?? f.properties.materiaux_des_murs;
        if (f.properties.usage_1 !== 'Annexe' && f.properties.usage_2 === 'Annexe') f.properties.usage_2 = null; }
      return new Response(JSON.stringify(j));
    };
  })()` });
  await cmd("Page.navigate", { url: a.site });
  await until("!!window.opengeoworld?.map?.getSource?.('buffer')", 60, "the site");
  // the slider only offers steps of 50 m
  await run(`(() => { const r = document.getElementById('radius'); r.step = 1; r.value = ${radius}; r.dispatchEvent(new Event('input')); opengeoworld.pick(${lat}, ${lon}, 'place'); const t = document.getElementById('traffic'); if (t && !t.checked) t.click(); document.getElementById('next1').click(); })()`);
  await until("opengeoworld.state.model && !opengeoworld.state.busy", 180, "the model");
  // street trees come from a slow public server: they are added a little later
  await until("/trees arrived/.test(document.getElementById('log').textContent) ? !opengeoworld.state.busy && /mapped positions/.test(document.getElementById('facts').textContent) : !/still on their way/.test(document.getElementById('facts').textContent)", 100, "the street trees").catch((e) => console.log(String(e)));
  // the download buttons make a Blob: keep it instead of saving a file
  const grab = async (button) => {
    const size = await run(`(async () => {
      let blob; const make = URL.createObjectURL, click = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = (b) => { blob = b; return make.call(URL, b); }; HTMLAnchorElement.prototype.click = () => {};
      document.getElementById('${button}').click();
      for (let i = 0; i < 600 && !blob; i++) await new Promise((r) => setTimeout(r, 100));
      URL.createObjectURL = make; HTMLAnchorElement.prototype.click = click;
      window.__bytes = new Uint8Array(await blob.arrayBuffer()); return __bytes.length; })()`);
    const parts = [];
    for (let i = 0; i < size; i += 3e6) parts.push(Buffer.from(await run(`(() => { let s = ''; const b = __bytes.subarray(${i}, ${i + 3e6}); for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode(...b.subarray(k, k + 32768)); return btoa(s); })()`), "base64"));
    await until("!opengeoworld.state.busy", 30, "the export");
    return Buffer.concat(parts);
  };
  save("model.glb", await grab("download"));
  save("place.geojson", await grab("downloadGeojson"));
  const { traffic, ...meta } = await run("opengeoworld.state.model.userData");
  // the middle of each sidewalk, path and lane, for people and cars (typed arrays become plain lists)
  save("traffic.json", await run("JSON.stringify(opengeoworld.state.traffic ? { ...opengeoworld.state.traffic.data, counts: opengeoworld.state.traffic.counts } : null, (k, v) => (ArrayBuffer.isView(v) ? Array.from(v, (n) => Math.round(n * 100) / 100) : v))"));
  save("meta.json", JSON.stringify({ ...meta, extracted: new Date().toISOString().slice(0, 10) }, null, 1));
  console.log(await run("document.getElementById('facts').textContent"));
  await cmd("Browser.close");
} finally {
  await wait(800);
  if (chrome.exitCode === null) chrome.kill();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
