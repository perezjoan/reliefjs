import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { EDITOR_COLORS } from "../editor-colors";

export type CubeLabelSide = "Back" | "Front" | "Left" | "Right" | "Top" | "Bottom";

const OFFSET = 0.505;

const PLACEMENT: Record<CubeLabelSide, { position: [number, number, number]; rotation: [number, number, number] }> = {
    Back: { position: [0, 0, -OFFSET], rotation: [0, Math.PI, 0] },
    Front: { position: [0, 0, OFFSET], rotation: [0, 0, 0] },
    Left: { position: [OFFSET, 0, 0], rotation: [0, Math.PI / 2, 0] },
    Right: { position: [-OFFSET, 0, 0], rotation: [0, -Math.PI / 2, 0] },
    Top: { position: [0, OFFSET, 0], rotation: [-Math.PI / 2, 0, 0] },
    Bottom: { position: [0, -OFFSET, 0], rotation: [Math.PI / 2, 0, 0] },
};

/** One word for a face of the orientation cube. */
export function createCubeLabel(side: CubeLabelSide): Mesh | null {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = EDITOR_COLORS.cubeText;
    ctx.font = "600 66px system-ui, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(side, 128, 132, 232);

    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;

    const label = new Mesh(
        new PlaneGeometry(1, 1),
        new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    );

    label.position.set(...PLACEMENT[side].position);
    label.rotation.set(...PLACEMENT[side].rotation);

    return label;
}
