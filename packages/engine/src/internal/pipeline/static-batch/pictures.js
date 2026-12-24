/**
 * The decoded pictures of batched textures are not needed any more: the
 * graphics card has the pixels in a texture array. For a large world they are
 * gigabytes. The compressed file is kept (`source.file`, from the model
 * loader), and the picture is decoded again as soon as something asks for it:
 * a mesh that left its batch, or another one that shows the same picture.
 */

/** Frees the texture on the graphics card and its decoded picture. */
export function letGo(texture) {
    const { source } = texture;
    const { data } = source;

    texture.dispose();

    if (source.file == null || typeof data?.close !== "function") return;

    source.data = {
        width: data.width,
        height: data.height,
        // three asks this before it sends a picture to the graphics card, and tries again later
        get complete() {
            decode(source);
            return false;
        },
    };
    data.close();
}

/** Decodes the picture again for a mesh that will be drawn by itself. Black until then (a few frames). */
export async function bringBack(texture) {
    const { source } = texture;

    if (source.data?.complete !== false) return;

    // three would warn about the missing picture at every draw
    texture.version = 0;
    await source.decoding;
    texture.needsUpdate = true;
}

function decode(source) {
    // same settings as the model loader
    source.decoding ??= createImageBitmap(source.file, {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
    })
        .then((picture) => (source.data = picture))
        .catch((e) => console.warn("picture could not be decoded again", e))
        .finally(() => (source.decoding = null));
}
