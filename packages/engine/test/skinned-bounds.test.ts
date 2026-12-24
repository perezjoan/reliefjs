import { Bone, Box3, Float32BufferAttribute, BufferGeometry, Matrix4, MeshBasicMaterial, Skeleton, SkinnedMesh, Sphere, Uint16BufferAttribute, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { measureBoneSpheres, poseBoundingSphere } from "../src/internal/pipeline/skinned-bounds.js";

/** A strip of points held by three bones, in a turned, moved and scaled mesh. */
function build() {
  const root = new Bone();
  const middle = new Bone();
  const tip = new Bone();
  root.add(middle);
  middle.add(tip);
  middle.position.y = 2;
  tip.position.y = 2;
  const positions: number[] = [];
  const index: number[] = [];
  const weight: number[] = [];
  for (let i = 0; i <= 12; i++) {
    positions.push(Math.sin(i), i / 2, Math.cos(i));
    const bone = Math.min(2, Math.floor(i / 5));
    index.push(bone, Math.min(2, bone + 1), 0, 0);
    weight.push(0.7, 0.3, 0, 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(index, 4));
  geometry.setAttribute("skinWeight", new Float32BufferAttribute(weight, 4));
  const mesh = new SkinnedMesh(geometry, new MeshBasicMaterial());
  mesh.position.set(5, -3, 2);
  mesh.rotation.set(0.3, 1, -0.5);
  mesh.scale.setScalar(1.2);
  mesh.add(root);
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton([root, middle, tip]));
  return { mesh, middle, tip };
}

/** The same thing, written with three's own classes. */
function slowSphere(mesh: SkinnedMesh, spheres: any[]) {
  const box = new Box3();
  for (const { bone, center, radius } of spheres) {
    const m = new Matrix4().multiplyMatrices(mesh.bindMatrixInverse, bone.matrixWorld);
    box.union(new Sphere(center.clone().applyMatrix4(m), radius * m.getMaxScaleOnAxis()).getBoundingBox(new Box3()));
  }
  return box.getBoundingSphere(new Sphere());
}

describe("bounds of a skinned mesh in its pose", () => {
  it("are the ones three's classes give, and hold every vertex", () => {
    const { mesh, middle, tip } = build();
    const spheres = measureBoneSpheres(mesh)!;
    const target = new Sphere();
    for (const angle of [0, 0.7, 2, -1.4]) {
      middle.rotation.z = angle;
      tip.rotation.x = -angle;
      tip.position.x = angle * 3;
      tip.scale.setScalar(1 + Math.abs(angle));
      mesh.updateMatrixWorld(true);
      expect(poseBoundingSphere(mesh, spheres, target)).toBe(true);
      const wanted = slowSphere(mesh, spheres);
      expect(target.radius).toBeCloseTo(wanted.radius, 5);
      expect(target.center.distanceTo(wanted.center)).toBeLessThan(1e-5);
      const v = new Vector3();
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, v);
        expect(target.distanceToPoint(v)).toBeLessThan(1e-5);
      }
    }
  });
});
