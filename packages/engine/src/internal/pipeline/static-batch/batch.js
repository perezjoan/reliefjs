import { Mesh } from "three";

import { mergeGeometries } from "./geometry";
import { createBatchMaterial, createBatchShadowMaterial, createTable } from "./material";
import { uvName } from "./rules";
import { TextureLayers } from "./texture-layers";

/** Drawn like three's BatchedMesh: one call for many ranges of one geometry. */
class BatchMesh extends Mesh {
    isBatchedMesh = true;

    // three's own tables per batched object: not used here
    _matricesTexture = null;
    _indirectTexture = null;
    _colorsTexture = null;
    colorTexture = null;

    _multiDrawInstances = null;
    _multiDrawCount = 0;

    constructor(geometry, material, size) {
        super(geometry, material);

        this.name = "static batch";
        this._multiDrawStarts = new Int32Array(size);
        this._multiDrawCounts = new Int32Array(size);
        this.customDepthMaterial = createBatchShadowMaterial();
        this.frustumCulled = false;
        this.matrixAutoUpdate = false;
        this.matrixWorldAutoUpdate = false;
        this.visible = false;
    }

    /** The meshes it stands for answer rays. */
    raycast() {}
}

/** The textures of a mesh that go into the batch. */
export function texturesOf(mesh) {
    const { map, emissiveMap } = mesh.lightingMaterials.material;

    return [map, emissiveMap].filter(Boolean);
}

/** Many meshes that never move, drawn with one call. */
export class Batch {
    /** Meshes not in it any more are null. */
    constructor(meshes) {
        this.meshes = meshes;
        this.size = this.left = meshes.length;
        /** What is drawn now, per mesh. */
        this.shown = new Uint8Array(meshes.length);
        /** World spheres: x, y, z, radius. NaN: not in the batch any more. */
        this.spheres = new Float64Array(meshes.length * 4);
        this.slots = new Int32Array(meshes.length);
        this.models = new Array(meshes.length);
        this.layers = null;
        this.mesh = null;
    }

    /** A generator: it stops now and then so that the caller can wait for the next frame. */
    *build(renderer) {
        const { meshes } = this;
        const layerOf = new Map();
        const textures = [];

        for (const mesh of meshes) {
            for (const texture of texturesOf(mesh)) {
                if (layerOf.has(texture.source)) continue;
                layerOf.set(texture.source, textures.length);
                textures.push(texture);
            }
        }

        const uvNames = textures.length ? meshes.map((mesh) => uvName(texturesOf(mesh)[0])) : null;
        const sample = meshes[0];

        const { geometry, starts, counts } = yield* mergeGeometries(meshes, uvNames);

        this.starts = starts;
        this.counts = counts;

        meshes.forEach((mesh, i) => {
            const { sphere, slot } = mesh._single;

            sphere.center.toArray(this.spheres, i * 4);
            this.spheres[i * 4 + 3] = sphere.radius;
            this.slots[i] = slot;
        });

        if (textures.length) {
            this.layers = new TextureLayers(renderer, textures);
            yield* this.layers.clear();

            for (let layer = 0; layer < textures.length; layer++) {
                yield;
                this.layers.copy(textures[layer], layer);
            }

            this.layers.finish();
        }

        const table = createTable(meshes, (texture) => layerOf.get(texture.source));

        this.table = table;
        this.mesh = new BatchMesh(
            geometry,
            createBatchMaterial(sample.lightingMaterials.material, table, this.layers?.texture),
            meshes.length
        );
        this.mesh.castShadow = sample.castShadow;
        this.mesh.receiveShadow = sample.receiveShadow;
    }

    /** This mesh is not drawn by the batch any more. */
    drop(i) {
        this.meshes[i] = null;
        this.spheres.fill(NaN, i * 4, i * 4 + 4);
        this.left--;
    }

    /** Tells three which ranges to draw: neighbours in one go. */
    updateRanges() {
        const { mesh, shown, starts, counts, size } = this;
        let n = 0;

        for (let i = 0; i < size; i++) {
            if (shown[i] === 0) continue;

            let count = counts[i];
            const start = starts[i];

            while (i + 1 < size && shown[i + 1] === 1) count += counts[++i];

            mesh._multiDrawStarts[n] = start * 4;
            mesh._multiDrawCounts[n] = count;
            n++;
        }

        mesh._multiDrawCount = n;
        mesh.visible = n > 0;
    }

    dispose() {
        this.layers?.dispose();
        this.table?.dispose();

        if (this.mesh == null) return;

        this.mesh.removeFromParent();
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
        this.mesh.customDepthMaterial.dispose();
    }
}
