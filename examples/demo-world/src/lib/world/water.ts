import type { Vec3 } from "./box-area";

/**
 * Water you can swim in: upright boxes, turned round the vertical, read from
 * `public/data/water.json`. Metres and m/s;
 * positions are the player's feet, as everywhere in the game. `depth` below is
 * how far the feet are under the surface.
 */

export interface WaterVolume {
  id: string;
  center: Vec3;
  /** Half size along the volume's own axes. */
  half: Vec3;
  /** Turn round Y (as three.js): the volume's own +x points to (cos yaw, 0, -sin yaw). */
  yaw: number;
  /** Height of the water's surface. */
  surfaceY: number;
  cos: number;
  sin: number;
}

/** Feet this deep when floating at the surface: water up to the shoulders. */
export const REST_DEPTH = 2.05;
/** Swimming starts here (water up to the chest)... */
export const SWIM_FROM = 1.75;
/** ...and ends here, with ground under the feet (coming up the steps). */
export const STAND_AT = 1.45;
/** Feet may be this much under the volume's bottom (skin of the floor). */
const BELOW = 0.5;

export const SWIM_SPEED = 5.5;
/** Up with Space, down with Shift. */
const RISE_SPEED = 3;
/** Up by itself, when not swimming. */
const FLOAT_UP = 1.3;
/** How fast the wanted speed takes hold (share per second): swimming, gliding on, and up / down. */
const STROKE_RATE = 5;
const GLIDE_RATE = 2.2;
const LIFT_RATE = 8;
/** Pull to the surface level per metre off it (LIFT_RATE / 4: settles without bobbing over it). */
const LEVEL_RATE = LIFT_RATE / 4;
/**
 * The follow camera looks a little down on the player (0.32) by itself: only
 * looking further down than this dives, and only looking up this much rises.
 */
const DIVE_FROM = 0.4;
const RISE_FROM = 0.12;

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** `[x, y, z]` or `{ x, y, z }`. */
function vec(v: any): Vec3 | null {
  const [x, y, z] = Array.isArray(v) ? v : [v?.x, v?.y, v?.z];
  return num(x) && num(y) && num(z) ? { x, y, z } : null;
}

/** The volumes in water.json: the list itself, or the whole file with its `web` list. Anything broken is left out. */
export function parseWater(json: unknown): WaterVolume[] {
  const list = Array.isArray(json) ? json : (json as any)?.web;
  if (!Array.isArray(list)) return [];
  const out: WaterVolume[] = [];
  list.forEach((v: any, i) => {
    const center = vec(v?.center);
    const half = vec(v?.half);
    if (!center || !half || half.x <= 0 || half.y <= 0 || half.z <= 0) return;
    const yaw = num(v.yaw) ? v.yaw : 0;
    const surfaceY = num(v.surfaceY) ? v.surfaceY : center.y + half.y;
    out.push({ id: String(v.id ?? i), center, half, yaw, surfaceY, cos: Math.cos(yaw), sin: Math.sin(yaw) });
  });
  return out;
}

/** The water `p` is in, if any. */
export function waterAt(volumes: readonly WaterVolume[], p: Vec3): WaterVolume | null {
  for (let i = 0; i < volumes.length; i++) {
    const v = volumes[i];
    if (p.y >= v.surfaceY || p.y < v.center.y - v.half.y - BELOW) continue;
    if (edgeDistance(v, p) >= 0) return v;
  }
  return null;
}

/** How far `p` is from the nearest side of the volume, seen from above; negative outside. */
export function edgeDistance(v: WaterVolume, p: Vec3): number {
  const dx = p.x - v.center.x;
  const dz = p.z - v.center.z;
  return Math.min(v.half.x - Math.abs(dx * v.cos - dz * v.sin), v.half.z - Math.abs(dx * v.sin + dz * v.cos));
}

/** Swimming or not, for a player `depth` deep (NaN or negative: out of the water). */
export function swimsAt(depth: number, swimming: boolean, grounded: boolean): boolean {
  if (!(depth > 0)) return false;
  // Up out of the water by a hair (a wave of speed) is still swimming; standing in the shallows is not.
  return swimming ? depth > STAND_AT || !grounded : depth > SWIM_FROM;
}

/** Walking in water is slower the deeper it is. */
export function wadeFactor(depth: number): number {
  return depth > 0 ? 1 - 0.5 * Math.min(1, depth / SWIM_FROM) : 1;
}

export interface SwimInput {
  /** -1..1: right, towards the view, and up (Space / Shift). */
  x: number;
  forward: number;
  up: number;
}

/** The up / down share of the view that steers: none around the follow camera's own angle. */
export function steerPitch(lookY: number): number {
  if (lookY < -DIVE_FROM) return (lookY + DIVE_FROM) / (1 - DIVE_FROM);
  if (lookY > RISE_FROM) return (lookY - RISE_FROM) / (1 - RISE_FROM);
  return 0;
}

/**
 * Moves the velocity `v` on by `dt` seconds. `look` is the camera's view
 * direction (unit length), `boost` the factor on the speed (fast, walk).
 */
export function swimStep(v: Vec3, input: SwimInput, look: Vec3, depth: number, boost: number, dt: number): void {
  const flat = Math.hypot(look.x, look.z);
  // Straight up or down there is no way ahead to read: then forward is only up / down.
  const fx = flat > 1e-4 ? look.x / flat : 0;
  const fz = flat > 1e-4 ? look.z / flat : 0;
  const steer = steerPitch(look.y);
  const level = Math.sqrt(1 - steer * steer);
  let wx = fx * level * input.forward - fz * input.x;
  let wy = steer * input.forward;
  let wz = fz * level * input.forward + fx * input.x;
  const length = Math.hypot(wx, wy, wz);
  const stroking = length > 0.05;
  const scale = stroking ? (SWIM_SPEED * boost * Math.min(1, length)) / length : 0;
  wx *= scale;
  wy *= scale;
  wz *= scale;
  wy += input.up * RISE_SPEED * boost;
  // Doing nothing: up to the surface by itself.
  if (!stroking && input.up === 0) wy = FLOAT_UP;
  // Never out of the water: slower and slower towards floating level, back down from above it.
  wy = Math.min(wy, (depth - REST_DEPTH) * LEVEL_RATE);

  const k = 1 - Math.exp(-(stroking ? STROKE_RATE : GLIDE_RATE) * dt);
  v.x += (wx - v.x) * k;
  v.z += (wz - v.z) * k;
  v.y += (wy - v.y) * (1 - Math.exp(-LIFT_RATE * dt));
}

/** After a step: what a wall or the floor took away is gone. `moved` is the real speed of the step. */
export function keepMoved(v: Vec3, moved: Vec3): void {
  v.x = held(v.x, moved.x);
  v.y = held(v.y, moved.y);
  v.z = held(v.z, moved.z);
}

function held(want: number, got: number): number {
  return want >= 0 ? Math.max(0, Math.min(want, got)) : Math.min(0, Math.max(want, got));
}
