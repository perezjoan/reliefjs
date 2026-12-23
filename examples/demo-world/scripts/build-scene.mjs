// Writes public/data/static-scene.json, water.json and drone.json from the list below.
//   node scripts/build-scene.mjs
// The scene can also be edited by hand in the studio (/studio); running this again starts over and drops those edits.
import fs from "node:fs";

const data = new URL("../public/data/", import.meta.url);
const scene = JSON.parse(fs.readFileSync(new URL("base-scene.json", import.meta.url), "utf8")); // sky, fog, light, player
const c = scene.components;

const FLAT = { x: 0, y: 0, z: 0 };
const add = (id, type, name, position, more) => (c[id] = { id, type, kit: "cyber", name, position, rotation: FLAT, ...more });

// The street was modelled in Blender (Z up). These turn a Blender point / direction into a world point / turn.
const S = 0.85;
const round = (v) => Math.round(v * 1000) / 1000;
const at = (x, y, z) => ({ x: round(S * (y - 145.2)), y: round(S * (z + 24.3)), z: round(15 + S * (x - 41.5)) });
const facing = (dx, dy) => ({ x: 0, y: round(Math.atan2(-dy, -dx)), z: 0 }); // a seat with no turn looks towards -Z

const START = at(41.5, 145.2, -24.3);
c.Player.position = { ...START, y: 0.05 };

// One model to look at, one with the moving people, one simple hidden model to walk on.
const model = (id, name, more = {}) =>
  add(id, "model", id, at(15.25, 144.7, -24), {
    rotation: { x: 0, y: -Math.PI / 2, z: 0 }, scale: { x: S, y: S, z: S },
    url: `/assets/street/${name}.glb`, mime_type: "model/gltf-binary", renderMode: "default", opacity: 1,
    envmap: "scene", envmapIntensity: 1, enableAnimation: false, animations: {}, center: false, ...more,
  });
model("street", "street");
model("street-people", "street-people", { enableAnimation: true, animations: { Scene: true } });
model("street-collision", "street-collision", { opacity: 0, useTransparency: true, collider: { enabled: true, rigidbodyType: "FIXED", colliderType: "MESH" } });

// Seats: [point on the cushion, direction you look when seated].
const seats = {
  "street-sofa": [[[45.112, 147.962, -23.76], [-0.993, -0.119]], [[45.25, 146.81, -23.76], [-0.993, -0.119]]],
  "room-sofa": [[[38.78, 140.95, -23.74], [-1, 0]], [[38.78, 139.85, -23.74], [-1, 0]]],
  "roof-sofa": [[[39, 154.03, -8.76], [0, -1]], [[40.2, 154.03, -8.76], [0, -1]]],
  "pool-chair": [47.9, 50.4, 52.9].map((x) => [[x, 168.25, -14.1], [0, -1]]),
  "bar-stool": [-18.6, -17.4, -16.2].map((x) => [[x, 162, -14.99], [0, 1]]),
};
for (const [name, list] of Object.entries(seats))
  list.forEach(([p, d], i) =>
    add(`${name}-${i}`, "seat", "Seat", at(...p), { rotation: facing(...d), scale: { x: 0.6, y: 1, z: 0.6 }, range: 1.4, heightOffset: 0, prompt: "Sit" }));

// Freight lift: street, terrace, roof deck. Each box stands on the floor of its stop.
[[-24.18, "Street"], [-15.5, "Terrace"], [-9.3, "Roof"]].forEach(([z, floorLabel], floor) => {
  const p = at(34.35, 150.65, z);
  add(`lift-${floor}`, "lift", "Lift", { ...p, y: round(p.y + 1.1) }, { scale: { x: 2.1, y: 2.2, z: 2.1 }, group: "Freight lift", floor, floorLabel });
});

// The shaft with the light rings beside it: walk in and float up to the roof deck.
const shaft = at(37.05, 150.65, -24.2);
add("gravity-up", "gravity-zone", "Gravity shaft", shaft, { scale: { x: 1.9, y: 1, z: 1.9 }, height: round(at(0, 0, -9.3).y - shaft.y + 0.35), strength: 6 });

// A courier drone that flies through the lane and round the back, for ever.
const loop = [[0.1, 9.9, 14.4], [0.1, 9.9, -5.4], [-0.2, 10.8, -8.4], [-0.5, 12.3, -14.4], [-0.5, 13.2, -18], [-0.6, 13.2, -21], [-2, 13.2, -26.4],
  [-2.6, 10.8, -33], [-7, 9.2, -36], [-11.7, 9, -33], [-11.7, 9, -15], [-11.7, 8.6, 6.75], [-10.4, 8.6, 17], [-5, 9.2, 19.5]];
// Nothing visible is closer than 1.4 m to this way (walls and cables measured): a point every 2 m keeps the curve on it.
const dense = loop.flatMap((p, i) => {
  const q = loop[(i + 1) % loop.length], n = Math.ceil(Math.hypot(...q.map((v, k) => v - p[k])) / 2);
  return Array.from({ length: n }, (_, j) => p.map((v, k) => round(v + ((q[k] - v) * j) / n)));
});
add("courier", "spline", "Flying courier", FLAT, {
  points: dense.flat(), closed: true, smoothness: 1000, display: false, color: "#5ad2ff", lineWidth: 3, opacity: 1,
  followerCount: 1, followerSpeed: 0.35, followerSpeedVariation: 0, followerOffsetVariation: FLAT, followerRotation: 0,
  preset: { type: "model", kit: "cyber", name: "Courier", url: "/assets/courier.glb", mime_type: "model/gltf-binary", position: FLAT, rotation: FLAT, scale: { x: 1.4, y: 1.4, z: 1.4 }, opacity: 1 },
});

// Quiet music over the whole street, fading out at its ends.
add("music", "music-zone", "Night music", at(20, 148, -20), { shape: "box", scale: { x: 70, y: 60, z: 90 }, url: "/assets/audio/night-street.wav", volume: 0.25, fadeDistance: 25, loop: true, restartOnEnter: false });

// Where players arrive once the world is saved in the studio (it adds a visible one if there is none).
add("portal-start", "portal", "Start", { ...START, y: 0.1 }, { scale: { x: 1, y: 1, z: 1 }, p_name: "Start", image: "", slug: "", cooldown: 1500, radius: 1, color: "#00ffff", opacity: 0, display: false });

scene.id = "demo-world";
const write = (name, value) => fs.writeFileSync(new URL(name, data), JSON.stringify(value, null, 2) + "\n");
write("static-scene.json", scene);

// Pool: the empty basin is part of the street model, the game fills this box with water. half = half sizes, y up.
const surface = -14.95, bottom = -18.3;
const mid = at(50.4, 163.4, (surface + bottom) / 2);
// not split into parts (the studio does that when it saves)
write("portals-index.json", []);
write("water.json", [{ id: "pool", center: [mid.x, mid.y, mid.z], half: [round(S * 3.7), round((S * (surface - bottom)) / 2), round(S * 4.7)], yaw: 0, surfaceY: at(0, 0, surface).y }]);
const pad = at(37.2, 146.9, -24.14);
write("drone.json", { pad: [pad.x, pad.y, pad.z] });

fs.rmSync(new URL("chunks", data), { recursive: true, force: true }); // written by the studio
console.log(Object.keys(c).length, "components");
