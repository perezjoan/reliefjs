import { Quaternion, Vector3 } from "three";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** A box turned any way. */
export interface BoxArea {
  center: Vec3;
  /** World to box-local rotation (the inverse of the box's rotation). */
  inverseRotation: { x: number; y: number; z: number; w: number };
  halfSize: Vec3;
}

export function vec(value: any, fallback = 0): Vec3 {
  const n = (v: unknown) => (Number.isFinite(v) ? (v as number) : fallback);
  return { x: n(value?.x), y: n(value?.y), z: n(value?.z) };
}

const _local = new Vector3();
const _q = new Quaternion();

export function pointInBox(box: BoxArea, point: Vec3): boolean {
  const r = box.inverseRotation;
  const p = _local
    .set(point.x - box.center.x, point.y - box.center.y, point.z - box.center.z)
    .applyQuaternion(_q.set(r.x, r.y, r.z, r.w));
  const h = box.halfSize;
  return Math.abs(p.x) <= h.x && Math.abs(p.y) <= h.y && Math.abs(p.z) <= h.z;
}
