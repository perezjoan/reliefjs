import { Raycaster, Vector2, Vector3 } from "three";
import Camera from "@reliefjs/engine/camera";
import SpaceFactory from "@reliefjs/engine/space";
import emitter from "@reliefjs/engine/internal/engine-emitter";
import { EngineEvents } from "@reliefjs/engine/internal/engine-events";
import type {
  DataLayerComponent,
  DataLayerPick,
} from "@reliefjs/engine/space/components/data-layer/data-layer-component";
import Events from "../editor-events";
import { MouseRaycast } from "../utils/mouse-raycast";
import type { Selector } from "./selector";

export interface FeaturePickedEvent {
  layer: DataLayerComponent | null;
  pick: DataLayerPick | null;
}

/** A click on a data layer: selects the layer and tells which feature it was. */
export class FeaturePicker {
  private raycaster = new Raycaster();
  private pointer = new Vector2();

  constructor(private selector: Selector) {}

  addEvents() {
    emitter.on(EngineEvents.CLICK, this.onClick);
  }

  removeEvents() {
    emitter.off(EngineEvents.CLICK, this.onClick);
  }

  private onClick = (e: any) => {
    if (e.raw?.shiftKey || this.selector.isTransformControlLocked) return;

    const layers = (SpaceFactory.current?.components?.byType("data-layer") ?? []) as DataLayerComponent[];
    if (layers.length === 0) return;

    this.pointer.set(e.normalized.x, -e.normalized.y);
    this.raycaster.setFromCamera(this.pointer, Camera.current);

    let found: FeaturePickedEvent = { layer: null, pick: null };
    for (const layer of layers) {
      const pick = layer.pick(this.raycaster);
      if (pick && !(found.pick?.distance <= pick.distance)) found = { layer, pick };
    }

    if (found.pick) {
      const { point, distance } = found.pick;
      const at = new Vector3(point.x, point.y, point.z);
      if (MouseRaycast.getInstance().isBehindObject(this.pointer, at, distance)) found = { layer: null, pick: null };
    }

    // After the selector has handled the same click.
    setTimeout(() => {
      if (found.layer && !this.selector.selection.has(found.layer)) this.selector.setSelection([found.layer]);
      emitter.emit(Events.FEATURE_PICKED, found);
    });
  };
}
