import { BufferAttribute, BufferGeometry, Quaternion, Sphere, Vector3 } from "three";

/** Vertices or triangles handled between two looks at the clock. */
const STRIDE = 2048;

const _scale = new Vector3();
const _quaternion = new Quaternion();
const _v = new Vector3();
const _t = new Vector3();
const { fround } = Math;

/** The same sum as in the vertex shader, so that surfaces stay exactly where they were. */
function rotate(v, { x, y, z, w }) {
    // t = cross(q, v) + w * v
    _t.set(
        y * v.z - z * v.y + w * v.x,
        z * v.x - x * v.z + w * v.y,
        x * v.y - y * v.x + w * v.z
    );

    return v.set(
        v.x + 2 * (y * _t.z - z * _t.y),
        v.y + 2 * (z * _t.x - x * _t.z),
        v.z + 2 * (x * _t.y - y * _t.x)
    );
}

function onGraphicsCard(attribute) {
    // only the graphics card needs the list: the meshes keep their own
    attribute.onUpload(() => (attribute.array = null));

    return attribute;
}

/**
 * Puts the meshes one after the other in one geometry, in world space. A
 * generator: it stops now and then so that the caller can wait for the next
 * frame. Returns the geometry and the place of each mesh in the index.
 */
export function* mergeGeometries(meshes, uvNames) {
    let vertices = 0;
    let indices = 0;

    for (const { geometry } of meshes) {
        vertices += geometry.attributes.position.count;
        indices += geometry.index ? geometry.index.count : geometry.attributes.position.count;
    }

    const positions = new Float32Array(vertices * 3);
    const normals = new Int16Array(vertices * 4);
    const uvs = uvNames ? new Float32Array(vertices * 2) : null;
    const index = new Uint32Array(indices);
    const starts = new Uint32Array(meshes.length);
    const counts = new Uint32Array(meshes.length);

    let base = 0;
    let at = 0;

    for (let row = 0; row < meshes.length; row++) {
        const { geometry, _single } = meshes[row];
        const { position, normal } = geometry.attributes;
        const uv = uvNames ? geometry.attributes[uvNames[row]] : null;
        const { wrapper } = _single;
        const { x, y, z } = wrapper.position;

        // the graphics card gets these rounded
        geometry.getWrapperScale(_scale, wrapper);
        _scale.set(fround(_scale.x), fround(_scale.y), fround(_scale.z));
        geometry.getWrapperQuaternion(_quaternion, wrapper);

        for (let i = 0; i < position.count; i++) {
            if (i % STRIDE === 0) yield;

            const v = base + i;

            rotate(_v.fromBufferAttribute(position, i).multiply(_scale), _quaternion);
            positions[v * 3] = _v.x + fround(x);
            positions[v * 3 + 1] = _v.y + fround(y);
            positions[v * 3 + 2] = _v.z + fround(z);

            // normals are scaled like positions: what the vertex shader does
            rotate(_v.fromBufferAttribute(normal, i).multiply(_scale), _quaternion).normalize();
            normals[v * 4] = Math.round(_v.x * 32767);
            normals[v * 4 + 1] = Math.round(_v.y * 32767);
            normals[v * 4 + 2] = Math.round(_v.z * 32767);
            normals[v * 4 + 3] = row;

            if (uv != null) {
                uvs[v * 2] = uv.getX(i);
                uvs[v * 2 + 1] = uv.getY(i);
            }
        }

        const own = geometry.index?.array;
        const count = own ? own.length : position.count;

        for (let i = 0; i < count; i++) {
            if (i % (STRIDE * 8) === 0) yield;

            index[at + i] = base + (own ? own[i] : i);
        }

        starts[row] = at;
        counts[row] = count;
        base += position.count;
        at += count;
    }

    const merged = new BufferGeometry();

    merged.setIndex(onGraphicsCard(new BufferAttribute(index, 1)));
    merged.setAttribute("position", onGraphicsCard(new BufferAttribute(positions, 3)));
    merged.setAttribute("normalRow", onGraphicsCard(new BufferAttribute(normals, 4, true)));
    if (uvs) merged.setAttribute("batchUv", onGraphicsCard(new BufferAttribute(uvs, 2)));

    // three would measure it from the list, after it is gone
    merged.boundingSphere = new Sphere(new Vector3(), Infinity);

    return { geometry: merged, starts, counts };
}
