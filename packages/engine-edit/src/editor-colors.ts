/**
 * Colours the editor draws with inside the 3D view. They match the studio's
 * css tokens (packages/studio/src/ui/styles/studio-theme.css), a little more
 * saturated because they sit on top of any scene.
 */
export const EDITOR_COLORS = {
    axis: {
        x: "#ff5c6c",
        y: "#43d17f",
        z: "#3f8cff",
    },
    axisHover: {
        x: "#ff97a2",
        y: "#8ef0b6",
        z: "#8fbcff",
    },
    gridMajor: "#7f9fd6",
    gridMinor: "#4a659c",
    selection: "#5ad2ff",
    zoneHover: "#5ad2ff",
    zoneActive: "#f08a24",
    cubeFace: "#0b1630",
    cubeEdge: "#5ad2ff",
    cubeText: "#e8eef9",
    warning: "#ff5c6c",
};
