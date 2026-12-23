import PipeLineMesh from "@reliefjs/engine/internal/pipeline/pipeline-mesh";
import { getTransformUI } from "../../component-editor/ui/transform-ui";
import { Component3DEditor } from "../../component-editor/ui-editor";
import type { GuiGroupDescriptor } from "@reliefjs/engine/space/gui-types";
import { disposeMesh } from "@reliefjs/engine/internal/utils/dispose";
import { EDITOR_COLORS } from "../../editor-colors";
import {
  CanvasTexture,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { AudioComponent } from "@reliefjs/engine/space/components/audio/audio-component";
import { Formats } from "@reliefjs/engine/space/formats";
import { getAudioOpts } from "../../component-editor/ui/audio-opts-ui";

/** Speaker sign that marks the sound in the editor; drawn here, nothing to load. */
function createSpeakerTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;

  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = EDITOR_COLORS.cubeFace;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = EDITOR_COLORS.cubeEdge;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 248);
    ctx.lineWidth = 13;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = EDITOR_COLORS.cubeText;
    ctx.stroke(
      new Path2D(
        "M52 104v48h34l46 40V64L86 104zM158 96a45 45 0 010 64M182 72a80 80 0 010 112",
      ),
    );
  }

  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;

  return map;
}

/** @internal */
export class AudioEditor extends Component3DEditor<AudioComponent> {
  //
  gui: GuiGroupDescriptor = {
    type: "group",
    children: {
      controls: {
        type: "folder",
        label: "Controls",
        children: {
          autoPlay: {
            type: "checkbox",
            label: "Auto Play",
            value: [this.data, "autoPlay"],
          },
          volume: {
            type: "number",
            label: "Volume",
            value: [this.data, "volume"],
            min: 0,
            max: 100,
            step: 1,
            format: Formats.pct,
          },
          audioType: {
            type: "select",
            label: "Play Sound Options",
            value: [this.data, "audioType"],
            items: getAudioOpts({ spatial: true, ambient: true }),
          },
          audioRange: {
            type: "number",
            label: "Audio Range",
            value: [this.data, "audioRange"],
            min: 1,
            max: 40,
            step: 0.1,
            visible: () => this.data.audioType === "spatial",
          },
          loop: {
            type: "checkbox",
            label: "Loop",
            value: [this.data, "loop"],
          },
          playbackRate: {
            type: "number",
            label: "Playback Rate",
            value: [this.data, "playbackRate"],
            min: 0.5,
            max: 2,
            step: 0.1,
          },
        },
      },
      transform: getTransformUI(this),
    },
  };

  selectionMesh = null;

  init() {
    const map = createSpeakerTexture();

    const material = new MeshBasicMaterial({
      map,
      side: 2,
    });

    this.selectionMesh = new PipeLineMesh(new PlaneGeometry(1, 1), material);

    // @ts-ignore
    this.component.stop();

    this.component.add(this.selectionMesh);

    const audio = this.component.audio;
    if (audio) {
      audio.addEventListener("play", () => this.updateUI());
      audio.addEventListener("pause", () => this.updateUI());
      audio.addEventListener("ended", () => this.updateUI());
    }
  }

  getSelectionMesh() {
    return this.selectionMesh;
  }

  onSelectedChanged(isSelected: boolean) {
    this.component._posAudio?.toggleRangeDebug(isSelected);
  }

  getGUI(): GuiGroupDescriptor {
    return this.gui;
  }

  dispose(): void {
    this.component.remove(this.selectionMesh);

    disposeMesh(this.selectionMesh);
  }
}
