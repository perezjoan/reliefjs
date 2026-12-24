import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat } from "three";

import { MeshShadowMaterial, MeshStandardMaterial } from "../../xtend";

/**
 * The lit material of a batch: three's standard material, with colour,
 * emissive light, roughness, metalness and texture layers read per mesh from
 * a small table (one row per mesh) instead of from uniforms.
 */

/** Pixels per mesh in the table. */
const COLUMNS = 3;

// The ranges of a batch are already in world space: three's own matrices per
// batched object are not used.
const NO_MATRICES = /* glsl */ `
#undef USE_BATCHING
`;

const VERTEX_START = /* glsl */ `${NO_MATRICES}
uniform highp sampler2D batchTable;
attribute vec4 normalRow;
flat varying vec4 vBatchColor;
flat varying vec4 vBatchLight;
#ifdef BATCH_TEXTURES
    attribute vec2 batchUv;
    varying vec2 vBatchUv;
    flat varying vec2 vBatchLayers;
#endif
`;

const VERTEX_MAIN = /* glsl */ `
    vec3 normal = normalRow.xyz;
    int batchRow = int(normalRow.w * 32767.0 + 0.5);
    vBatchColor = texelFetch(batchTable, ivec2(0, batchRow), 0);
    vBatchLight = texelFetch(batchTable, ivec2(1, batchRow), 0);
    #ifdef BATCH_TEXTURES
        vBatchUv = batchUv;
        vBatchLayers = texelFetch(batchTable, ivec2(2, batchRow), 0).xy;
    #endif
`;

const FRAGMENT_START = /* glsl */ `
flat varying vec4 vBatchColor;
flat varying vec4 vBatchLight;
#ifdef BATCH_TEXTURES
    uniform highp sampler2DArray batchTextures;
    varying vec2 vBatchUv;
    flat varying vec2 vBatchLayers;
#endif
`;

const FRAGMENT_CHUNKS = {
    map_fragment: /* glsl */ `
    diffuseColor.rgb = vBatchColor.rgb;
    totalEmissiveRadiance = vBatchLight.rgb;
    #ifdef BATCH_MAP
        diffuseColor *= texture(batchTextures, vec3(vBatchUv, vBatchLayers.x));
    #endif
`,
    emissivemap_fragment: /* glsl */ `
    #ifdef BATCH_EMISSIVE
        totalEmissiveRadiance *= texture(batchTextures, vec3(vBatchUv, vBatchLayers.y)).rgb;
    #endif
`,
    roughnessmap_fragment: `float roughnessFactor = vBatchColor.a;`,
    metalnessmap_fragment: `float metalnessFactor = vBatchLight.a;`,
};

const _emissive = new Color();

/** One row per mesh: what its own material says. `layerOf` gives the layer of a texture. */
export function createTable(meshes, layerOf) {
    const data = new Float32Array(meshes.length * COLUMNS * 4);

    meshes.forEach((mesh, i) => {
        const material = mesh.lightingMaterials.material;
        const { color, map, emissiveMap } = material;

        _emissive.copy(material.emissive).multiplyScalar(material.emissiveIntensity);

        data.set(
            [
                color.r,
                color.g,
                color.b,
                material.roughness,
                _emissive.r,
                _emissive.g,
                _emissive.b,
                material.metalness,
                map ? layerOf(map) : 0,
                emissiveMap ? layerOf(emissiveMap) : 0,
            ],
            i * COLUMNS * 4
        );
    });

    const table = new DataTexture(data, COLUMNS, meshes.length, RGBAFormat, FloatType);

    table.minFilter = table.magFilter = NearestFilter;
    table.needsUpdate = true;

    return table;
}

/** `sample`: the material of one of the meshes; they all share its other settings. */
export function createBatchMaterial(sample, table, textures) {
    const defines = { STATIC_BATCH: "" };
    const uniforms = { batchTable: { value: table } };

    if (textures != null) {
        defines.BATCH_TEXTURES = "";
        uniforms.batchTextures = { value: textures };
        if (sample.map) defines.BATCH_MAP = "";
        if (sample.emissiveMap) defines.BATCH_EMISSIVE = "";
    }

    const material = new MeshStandardMaterial({
        defines,
        uniforms,
        vertexShaderHooks: { prefix: VERTEX_START, main: VERTEX_MAIN },
        fragmentShaderHooks: { prefix: FRAGMENT_START },
        chunks: { fragment: FRAGMENT_CHUNKS },
    });

    material.copy(sample);
    material.map = null;
    material.emissiveMap = null;
    material.name = "static batch";

    return material;
}

export function createBatchShadowMaterial() {
    return new MeshShadowMaterial({
        defines: { STATIC_BATCH: "" },
        vertexShaderHooks: { prefix: NO_MATRICES },
    });
}
