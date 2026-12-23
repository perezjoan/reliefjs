// Writes public/worlds/district/data/static-scene.json (Place des Vosges, Paris) from the list below.
//   node scripts/build-district.mjs
// The models and layers come from scripts/district (see its README). The scene can also be edited by hand in the
// studio (/studio?world=district); running this again starts over and drops those edits.
import fs from "node:fs";

const folder = new URL("../public/worlds/district/", import.meta.url), data = new URL("data/", folder);
const scene = JSON.parse(fs.readFileSync(new URL("base-district.json", import.meta.url), "utf8")); // sky, haze, light, player
const place = JSON.parse(fs.readFileSync(new URL("place.json", folder), "utf8")); // where the model is on Earth
const c = scene.components;

const add = (id, type, name, more) => (c[id] = { id, type, kit: "cyber", name, ...more });
const ZERO = { x: 0, y: 0, z: 0 }, ONE = { x: 1, y: 1, z: 1 };

// y = 0 is the ground at the middle of the place, x is east and z is south.
const START = { x: 8, y: 0.2, z: -30 };
c.Player.position = START;

const model = (id, name, more = {}) =>
  add(id, "model", name, {
    position: ZERO, rotation: ZERO, scale: ONE, url: `/worlds/district/${id}.glb`, mime_type: "model/gltf-binary", renderMode: "default",
    opacity: 1, envmap: "scene", envmapIntensity: 1, enableAnimation: false, animations: {}, center: false, ...more,
  });
model("ground", "Ground and streets");
model("buildings", "Buildings");
model("trees", "Trees");
model("collision", "Collision", { opacity: 0, useTransparency: true, collider: { enabled: true, rigidbodyType: "FIXED", colliderType: "MESH" } });

add("geo", "geo-reference", "Place des Vosges, Paris", { lat: place.lat, lon: place.lon, altitude: place.altitude, heading: 0, timeZone: place.timeZone, heights: "/worlds/district/heights.json" });
add("sun", "sun", "Sun", { date: "2026-06-21", time: 17, playing: false, speed: 0.5, shadows: true, sky: true });

const layer = (id, name, file, more) =>
  add(id, "data-layer", name, {
    url: `/worlds/district/layers/${file}`, property: "", color: "#3f8cff", ramp: "viridis", classes: 5, method: "quantile", heightProperty: "", heightScale: 1,
    baseProperty: "", size: 2, opacity: 1, visible: false, labelProperty: "", unit: "", replaces: "", ...more,
  });
layer("layer-buildings", "Buildings: year built", "buildings.geojson", { property: "year_built", classes: 6, heightProperty: "height_m", baseProperty: "ground_alt_m", labelProperty: "name", unit: "year built", replaces: "buildings" });
layer("layer-trees", "Street and park trees", "trees.geojson", { property: "height_m", ramp: "greens", classes: 4, heightProperty: "height_m", size: 3, unit: "metres high", replaces: "trees" });
layer("layer-streets", "Streets: width", "streets.geojson", { property: "width_m", ramp: "blues", labelProperty: "name", unit: "metres wide", size: 4 });
layer("layer-places", "Shops and places", "places.csv", { property: "group", ramp: "categories", method: "category", labelProperty: "name", unit: "kind of place", baseProperty: "top_alt_m", size: 3 });
layer("layer-population", "Residents per km2 (100 m cells)", "population.geojson", { property: "residents_per_km2", ramp: "heat", opacity: 0.4, baseProperty: "map_alt_m", unit: "residents per km2, 2025" });
add("street-life", "street-life", "People and cars", { url: "/worlds/district/street-life.json", visible: true, withLayer: "layer-population", amount: 0.45 });

// Where players arrive once the world is saved in the studio (it adds a visible one if there is none).
add("portal-start", "portal", "Start", { position: { ...START, y: 0.1 }, rotation: ZERO, scale: ONE, p_name: "Start", image: "", slug: "", cooldown: 1500, radius: 1, color: "#00ffff", opacity: 0, display: false });

fs.mkdirSync(data, { recursive: true });
fs.writeFileSync(new URL("static-scene.json", data), JSON.stringify(scene, null, 2) + "\n");
// not split into parts (the studio does that when it saves), no pools, no waiting drone
for (const [name, value] of [["portals-index.json", "[]"], ["water.json", "[]"], ["drone.json", "{}"]]) fs.writeFileSync(new URL(name, data), value + "\n");
for (const name of ["uploaded_assets.json", "uploaded_avatars.json"]) if (!fs.existsSync(new URL(name, data))) fs.writeFileSync(new URL(name, data), "[]\n");
fs.rmSync(new URL("chunks", data), { recursive: true, force: true }); // written by the studio
console.log(Object.keys(c).length, "components");
