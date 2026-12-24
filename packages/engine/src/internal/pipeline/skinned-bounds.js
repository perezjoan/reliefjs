import { Box3, Sphere, Vector3 } from "three";

/**
 * Bounding sphere of a skinned mesh that follows its current pose.
 *
 * three.js culls and depth-sorts a SkinnedMesh with `boundingSphere`, which it
 * computes once (in whatever pose the mesh is in at that moment, usually the
 * rest pose) and never updates. Animated layers whose parts travel far from
 * their rest spot (people walking, objects flying past a window, one mesh per
 * material) were then culled while in plain view, or sorted against glass
 * and pictures as if they were still at their rest spot.
 *
 * Here each bone gets, once, the sphere around the vertices it moves (in the
 * bone's own space, from the bind pose). Each frame the mesh's sphere is the
 * one enclosing those bone spheres, moved by the bones' current matrices:
 * a few dozen sphere transforms instead of every vertex. A vertex shared by
 * several bones lies between its per-bone positions, so the enclosing sphere
 * still contains it.
 */

const _v = new Vector3();
const _box = new Box3();

/** Per-bone spheres in bone space, or null if the mesh can't be measured. */
export function measureBoneSpheres(mesh) {
    const geometry = mesh.geometry;
    const skeleton = mesh.skeleton;
    const position = geometry?.attributes?.position;
    const skinIndex = geometry?.attributes?.skinIndex;
    const skinWeight = geometry?.attributes?.skinWeight;

    if (!skeleton || !position || !skinIndex || !skinWeight) return null;

    const bones = skeleton.bones;
    const inverses = skeleton.boneInverses;
    const boxes = bones.map(() => new Box3());

    for (let i = 0; i < position.count; i++) {
        for (let k = 0; k < 4; k++) {
            if (skinWeight.getComponent(i, k) <= 0) continue;

            const b = skinIndex.getComponent(i, k);

            if (!inverses[b]) continue;

            // Vertex in the bone's space: boneInverse * bindMatrix * v
            _v.fromBufferAttribute(position, i)
                .applyMatrix4(mesh.bindMatrix)
                .applyMatrix4(inverses[b]);

            boxes[b].expandByPoint(_v);
        }
    }

    const spheres = [];

    boxes.forEach((box, b) => {
        if (box.isEmpty()) return;

        const sphere = box.getBoundingSphere(new Sphere());

        spheres.push({ bone: bones[b], center: sphere.center, radius: sphere.radius });
    });

    return spheres.length ? spheres : null;
}

/**
 * Write into `target` (mesh space) the sphere enclosing the bone spheres in
 * their current pose. Returns false if there is nothing to measure.
 */
export function poseBoundingSphere(mesh, boneSpheres, target) {
    if (!boneSpheres || boneSpheres.length === 0) return false;

    // Mesh space = bindMatrixInverse * bone.matrixWorld * (bone space). Written
    // out: this runs for thousands of bones per frame.
    const m = mesh.bindMatrixInverse.elements;
    const meshScale = mesh.bindMatrixInverse.getMaxScaleOnAxis();

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < boneSpheres.length; i++) {
        const { bone, center, radius } = boneSpheres[i];
        const b = bone.matrixWorld.elements;

        const wx = b[0] * center.x + b[4] * center.y + b[8] * center.z + b[12];
        const wy = b[1] * center.x + b[5] * center.y + b[9] * center.z + b[13];
        const wz = b[2] * center.x + b[6] * center.y + b[10] * center.z + b[14];

        const x = m[0] * wx + m[4] * wy + m[8] * wz + m[12];
        const y = m[1] * wx + m[5] * wy + m[9] * wz + m[13];
        const z = m[2] * wx + m[6] * wy + m[10] * wz + m[14];

        const scale = Math.sqrt(
            Math.max(
                b[0] * b[0] + b[1] * b[1] + b[2] * b[2],
                b[4] * b[4] + b[5] * b[5] + b[6] * b[6],
                b[8] * b[8] + b[9] * b[9] + b[10] * b[10]
            )
        );
        const r = radius * scale * meshScale;

        if (x - r < minX) minX = x - r;
        if (y - r < minY) minY = y - r;
        if (z - r < minZ) minZ = z - r;
        if (x + r > maxX) maxX = x + r;
        if (y + r > maxY) maxY = y + r;
        if (z + r > maxZ) maxZ = z + r;
    }

    _box.min.set(minX, minY, minZ);
    _box.max.set(maxX, maxY, maxZ);
    _box.getBoundingSphere(target);

    return true;
}
