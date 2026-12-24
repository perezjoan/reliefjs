import {
    ClampToEdgeWrapping,
    DataArrayTexture,
    LinearFilter,
    LinearMipmapLinearFilter,
    LinearMipmapNearestFilter,
    MirroredRepeatWrapping,
    NearestFilter,
    NearestMipmapLinearFilter,
    NearestMipmapNearestFilter,
    RepeatWrapping,
    SRGBColorSpace,
} from "three";

import { usesMipmaps } from "./rules";

/** Graphics memory of one array at most: that much is needed twice for a moment. */
const MAX_BYTES = 128 * 1024 * 1024;

const GL_NAMES = {
    [RepeatWrapping]: "REPEAT",
    [ClampToEdgeWrapping]: "CLAMP_TO_EDGE",
    [MirroredRepeatWrapping]: "MIRRORED_REPEAT",
    [NearestFilter]: "NEAREST",
    [NearestMipmapNearestFilter]: "NEAREST_MIPMAP_NEAREST",
    [NearestMipmapLinearFilter]: "NEAREST_MIPMAP_LINEAR",
    [LinearFilter]: "LINEAR",
    [LinearMipmapNearestFilter]: "LINEAR_MIPMAP_NEAREST",
    [LinearMipmapLinearFilter]: "LINEAR_MIPMAP_LINEAR",
};

/** How many textures like this one fit in one array. */
export function maxLayers(texture, limit = 256) {
    const { width, height } = texture.image;

    return Math.max(1, Math.min(limit, Math.floor(MAX_BYTES / (width * height * 4))));
}

/**
 * Textures of the same size and settings as the layers of one texture array.
 * The pixels, smaller versions included, are copied on the graphics card from
 * the textures three already put there: nothing is compressed or resized again.
 */
export class TextureLayers {
    constructor(renderer, textures) {
        const gl = renderer.getContext();
        const sample = textures[0];
        const { width, height } = sample.image;

        this.renderer = renderer;
        this.gl = gl;
        this.width = width;
        this.height = height;
        this.levels = usesMipmaps(sample) ? Math.floor(Math.log2(Math.max(width, height))) + 1 : 1;
        this.from = gl.createFramebuffer();
        this.to = gl.createFramebuffer();

        // three only binds it: it is made and filled here
        this.texture = new DataArrayTexture(null, width, height, textures.length);
        this.handle = gl.createTexture();
        renderer.properties.get(this.texture).__webglTexture = this.handle;

        const target = gl.TEXTURE_2D_ARRAY;

        renderer.state.bindTexture(target, this.handle);
        gl.texStorage3D(
            target,
            this.levels,
            sample.colorSpace === SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8,
            width,
            height,
            textures.length
        );
        gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl[GL_NAMES[sample.wrapS]]);
        gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl[GL_NAMES[sample.wrapT]]);
        gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl[GL_NAMES[sample.magFilter]]);
        gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl[GL_NAMES[sample.minFilter]]);

        const anisotropic = renderer.extensions.get("EXT_texture_filter_anisotropic");

        if (anisotropic && sample.anisotropy > 1 && sample.magFilter !== NearestFilter) {
            gl.texParameterf(
                target,
                anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
                Math.min(sample.anisotropy, renderer.capabilities.getMaxAnisotropy())
            );
        }
    }

    /**
     * Writes every level once, from a buffer on the graphics card. Otherwise the
     * browser does it at the first copy, on Windows from normal memory, and
     * keeps a second copy of the whole array there. Yields after each level.
     */
    *clear() {
        const { gl, width, height, texture } = this;
        const { depth } = texture.image;
        const target = gl.PIXEL_UNPACK_BUFFER;
        const buffer = gl.createBuffer();

        for (let level = 0; level < this.levels; level++) {
            const w = Math.max(1, width >> level);
            const h = Math.max(1, height >> level);

            this.renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, this.handle);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.bindBuffer(target, buffer);
            if (level === 0) gl.bufferData(target, w * h * depth * 4, gl.STREAM_COPY);
            gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, level, 0, 0, 0, w, h, depth, gl.RGBA, gl.UNSIGNED_BYTE, 0);
            gl.bindBuffer(target, null);

            if (level === this.levels - 1) gl.deleteBuffer(buffer);
            yield true;
        }
    }

    copy(texture, layer) {
        const { gl, renderer } = this;
        const { state } = renderer;

        renderer.initTexture(texture);

        const source = renderer.properties.get(texture).__webglTexture;

        if (source == null) throw new Error("texture without a picture");

        const read = gl.READ_FRAMEBUFFER;
        const draw = gl.DRAW_FRAMEBUFFER;
        const color = gl.COLOR_ATTACHMENT0;

        state.bindFramebuffer(read, this.from);
        state.bindFramebuffer(draw, this.to);
        // a blit is cut by the scissor
        state.setScissorTest(false);

        // A blit and not copyTexSubImage3D: on Windows the browser makes that one
        // through normal memory.
        for (let level = 0; level < this.levels; level++) {
            const width = Math.max(1, this.width >> level);
            const height = Math.max(1, this.height >> level);

            gl.framebufferTexture2D(read, color, gl.TEXTURE_2D, source, level);
            gl.framebufferTextureLayer(draw, color, this.handle, level, layer);
            gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        }

        state.bindFramebuffer(read, null);
        renderer.setRenderTarget(renderer.getRenderTarget());
    }

    /** All layers are copied. */
    finish() {
        this.gl.deleteFramebuffer(this.from);
        this.gl.deleteFramebuffer(this.to);
        this.from = this.to = null;
    }

    dispose() {
        if (this.from) this.finish();
        this.gl.deleteTexture(this.handle);
        this.renderer.properties.remove(this.texture);
    }
}
