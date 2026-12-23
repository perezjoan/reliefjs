import { Vector3 } from "three";

const THIGH = /(upleg|upperleg)$/i;
const BACKSIDE = /hips$/i;
/** Where along the thigh (hip 0, knee 1) its underside is measured: the part that lies on a seat. */
const ALONG = [0.35, 0.5, 0.65];

/** Height where the vertical line through (x, z) meets triangle abc, or null. */
function heightAt(a: Vector3, b: Vector3, c: Vector3, x: number, z: number): number | null {
  const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
  if (Math.abs(d) < 1e-12) return null;
  const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
  const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
  if (u < 0 || v < 0 || u + v > 1) return null;
  return u * a.y + v * b.y + (1 - u - v) * c.y;
}

/**
 * World height of what rests on a seat in the current pose: the underside of
 * the thighs, found straight below the thigh bones (the first skin under the
 * bone). Coat tails, robes and wide skirts hang lower and must not count: they
 * would be put on the seat with the body floating above them. Models where
 * nothing is found under the bones use the lowest point of the thighs and
 * backside, and so do legless avatars: their robe and tail lie on the seat.
 * Null if the model has no skinned mesh to measure.
 */
export function lowestSeatedPoint(model: any, legless = false): number | null {
  let lowest = Infinity;
  const probes = new Map<string, { at: Vector3; under: number }>();
  model?.traverse((mesh: any) => {
    if (!mesh.isSkinnedMesh || !mesh.visible) return;
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
    if (!position || !skinIndex || !skinWeight) return;
    const isThigh: boolean[] = [];
    const isBackside: boolean[] = [];
    for (const bone of mesh.skeleton.bones) {
      const thigh = THIGH.test(bone.name);
      isThigh.push(thigh);
      isBackside.push(BACKSIDE.test(bone.name));
      const knee = thigh && bone.children.find((c: any) => c.isBone);
      if (!knee || probes.has(bone.name + ALONG[0])) continue;
      const a = bone.getWorldPosition(new Vector3());
      const b = knee.getWorldPosition(new Vector3());
      for (const t of ALONG) probes.set(bone.name + t, { at: a.clone().lerp(b, t), under: -Infinity });
    }
    const points: (Vector3 | null)[] = [];
    for (let i = 0; i < position.count; i++) {
      // The bone with the most influence on this vertex.
      let best = 0;
      for (let k = 1; k < 4; k++)
        if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k;
      const bone = skinIndex.getComponent(i, best);
      if (!isThigh[bone] && !isBackside[bone]) {
        points.push(null);
        continue;
      }
      const v = new Vector3().fromBufferAttribute(position, i);
      mesh.applyBoneTransform(i, v);
      v.applyMatrix4(mesh.matrixWorld);
      points.push(v);
      if (v.y < lowest) lowest = v.y;
    }
    const index = mesh.geometry.index;
    const count = index ? index.count : position.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const a = points[index ? index.getX(i) : i];
      const b = points[index ? index.getX(i + 1) : i + 1];
      const c = points[index ? index.getX(i + 2) : i + 2];
      if (!a || !b || !c) continue;
      for (const probe of probes.values()) {
        const y = heightAt(a, b, c, probe.at.x, probe.at.z);
        if (y != null && y < probe.at.y && y > probe.under) probe.under = y;
      }
    }
  });
  if (legless) return Number.isFinite(lowest) ? lowest : null;
  const under = [...probes.values()].map((p) => p.under).filter(Number.isFinite);
  if (under.length) return Math.min(...under);
  return Number.isFinite(lowest) ? lowest : null;
}
