import {
    LinearMipmapLinearFilter,
    LinearMipmapNearestFilter,
    NearestMipmapLinearFilter,
    NearestMipmapNearestFilter,
    NormalBlending,
    RGBAFormat,
    UnsignedByteType,
} from "three";

/** Larger meshes gain nothing from sharing a draw call. */
export const MAX_MESH_VERTICES = 150000;

/** Maps that a batch cannot give per mesh. */
const OTHER_MAPS = [
    "alphaMap",
    "aoMap",
    "bumpMap",
    "displacementMap",
    "lightMap",
    "metalnessMap",
    "normalMap",
    "roughnessMap",
];

const MIPMAP_FILTERS = [
    LinearMipmapLinearFilter,
    LinearMipmapNearestFilter,
    NearestMipmapLinearFilter,
    NearestMipmapNearestFilter,
];

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

export function usesMipmaps(texture) {
    return texture.generateMipmaps === true && MIPMAP_FILTERS.includes(texture.minFilter);
}

/** Textures with the same key fit in one texture array. Null: the texture must stay as it is. */
export function textureKey(texture) {
    const { width, height, complete } = texture.image ?? {};

    if (
        !(width > 0 && height > 0) ||
        // still being decoded
        complete === false ||
        texture.isVideoTexture ||
        texture.isCompressedTexture ||
        texture.isRenderTargetTexture ||
        texture.format !== RGBAFormat ||
        texture.type !== UnsignedByteType ||
        texture.internalFormat != null ||
        texture.mipmaps?.length > 0 ||
        // moved or turned textures: their place is worked out in the shader
        texture.offset.x !== 0 ||
        texture.offset.y !== 0 ||
        texture.repeat.x !== 1 ||
        texture.repeat.y !== 1 ||
        texture.rotation !== 0
    ) {
        return null;
    }

    return [
        width,
        height,
        texture.colorSpace,
        texture.wrapS,
        texture.wrapT,
        texture.magFilter,
        texture.minFilter,
        texture.anisotropy,
        usesMipmaps(texture),
    ].join();
}

/**
 * Meshes with the same key can be drawn together: they differ only by colour,
 * light, roughness, metalness and by what is in their textures.
 * Null: the mesh must be drawn on its own.
 */
export function batchKey(mesh) {
    const material = mesh.lightingMaterials?.material;
    const { geometry, pipelineOptions: options } = mesh;
    const { position, normal } = geometry.attributes;

    if (
        material?.isMeshStandardMaterial !== true ||
        material.isMeshPhysicalMaterial ||
        material.visible === false ||
        material.transparent ||
        material.opacity < 1 ||
        material.alphaTest > 0 ||
        material.alphaHash ||
        material.vertexColors ||
        material.wireframe ||
        material.blending !== NormalBlending ||
        !material.depthTest ||
        !material.depthWrite ||
        !material.colorWrite ||
        material.stencilWrite ||
        material.polygonOffset ||
        material.clippingPlanes?.length > 0 ||
        material._data?.plugins?.length > 0 ||
        geometry.opts?.plugins?.length > 0 ||
        OTHER_MAPS.some((name) => material[name] != null) ||
        position == null ||
        normal == null ||
        position.count > MAX_MESH_VERTICES ||
        mesh.customDepthMaterial?.alphaTest > 0 ||
        mesh.renderOrder !== 0 ||
        mesh.layers.mask !== 1 ||
        mesh.children.length > 0 ||
        options.visibleOnDiffuse === false ||
        options.visibleOnOcclusion === false ||
        options.visibleOnMirror === false ||
        options.overrideOcclusionMaterial != null ||
        IDENTITY.some((value, i) => mesh.matrixWorld.elements[i] !== value)
    ) {
        return null;
    }

    const { map, emissiveMap } = material;
    const texture = map ?? emissiveMap;
    let textures = "";

    if (texture != null) {
        textures = textureKey(texture);

        if (textures == null || geometry.attributes[uvName(texture)] == null) return null;

        // one place on the texture and one texture array for both
        if (
            map != null &&
            emissiveMap != null &&
            (map.channel !== emissiveMap.channel || textureKey(emissiveMap) !== textures)
        ) {
            return null;
        }
    }

    return [
        map != null,
        emissiveMap != null,
        textures,
        material.side,
        material.shadowSide,
        material.forceSinglePass,
        material.flatShading,
        material.fog,
        material.toneMapped,
        material.dithering,
        material.precision,
        material.envMap?.uuid,
        material.envMapIntensity,
        mesh.castShadow,
        mesh.receiveShadow,
    ].join("|");
}

/** The attribute holding the places on this texture. */
export function uvName(texture) {
    return texture.channel > 0 ? `uv${texture.channel}` : "uv";
}
