import type { IconId } from "./icon-paths";

/** Which line icon stands for a component type, an asset type or a file type. */
const COMPONENT_ICONS: Record<string, IconId> = {
  audio: "audio",
  avatar: "avatar",
  background: "sky",
  batch: "batch",
  behavior: "behavior",
  bird: "bird",
  birds: "bird",
  camera: "camera",
  "chat-zone": "chat",
  cloud: "cloud",
  clouds: "cloud",
  destination: "destination",
  "data-layer": "data-layer",
  dialog: "dialog",
  envmap: "sphere",
  fog: "fog",
  "geo-reference": "globe",
  godray: "rays",
  godrays: "rays",
  grass: "grass",
  "gravity-zone": "gravity",
  group: "group",
  iframe: "frame",
  image: "image",
  instancedmesh: "instanced-mesh",
  "instanced-mesh": "instanced-mesh",
  interaction: "interaction",
  lift: "lift",
  lighting: "light",
  light: "light",
  mesh: "mesh",
  model: "model",
  "music-zone": "music",
  navmesh: "navmesh",
  platform: "mesh",
  player: "avatar",
  portal: "portal",
  postprocessing: "effects",
  "post-processing": "effects",
  quarks: "particles",
  particle: "particles",
  particles: "particles",
  rain: "rain",
  reflector: "mirror",
  script: "script",
  scriptablebehavior: "behavior",
  seat: "seat",
  sky: "sky",
  spawn: "destination",
  sun: "sun",
  "street-life": "avatar",
  spline: "spline",
  terrain: "terrain",
  text: "text",
  "token-gate": "gate",
  video: "video",
  "video-screen": "screen",
  vrm: "avatar",
  "vrm-anims": "animation",
  vrmanims: "animation",
  water: "water",
  wave: "water",
};

/** Icon for a component type. Unknown types fall back on a word in the name. */
export function iconForType(type?: string | null): IconId {
  if (!type) return "model";

  const key = type.toLowerCase();

  if (COMPONENT_ICONS[key]) return COMPONENT_ICONS[key];

  const part = Object.keys(COMPONENT_ICONS)
    .filter((it) => it.length > 3 && key.includes(it))
    .sort((a, b) => b.length - a.length)[0];

  return part ? COMPONENT_ICONS[part] : "model";
}

export function iconForMime(mimeType?: string | null): IconId {
  if (!mimeType) return "file";
  if (mimeType.includes("vrm")) return "avatar";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType.endsWith("json") && !mimeType.startsWith("model/")) return "data-layer";
  if (mimeType === "text/csv" || mimeType === "text/tab-separated-values" || mimeType === "text/plain") return "data-layer";
  if (mimeType.startsWith("model/") || mimeType.includes("gltf")) return "model";

  return "file";
}
