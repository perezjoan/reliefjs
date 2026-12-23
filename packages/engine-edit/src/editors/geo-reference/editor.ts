import { Component3DEditor } from "../../component-editor/ui-editor";
import { studioControl } from "../../component-editor/studio-control";
import type { GeoReferenceComponent } from "@reliefjs/engine/space/components/geo-reference/geo-reference-component";
import type { GuiGroupDescriptor } from "@reliefjs/engine/space/gui-types";

/** @internal */
export class GeoReferenceEditor extends Component3DEditor<GeoReferenceComponent> {
  defaultColliderUI = false;

  getGUI(): GuiGroupDescriptor {
    const { data } = this;

    return {
      type: "group",
      children: {
        place: {
          type: "folder",
          label: "Centre of the world",
          defaultOpen: true,
          children: {
            lat: studioControl({ control: "number-field", label: "Latitude", value: [data, "lat"], min: -90, max: 90, decimals: 6, suffix: "°" }),
            lon: studioControl({ control: "number-field", label: "Longitude", value: [data, "lon"], min: -180, max: 180, decimals: 6, suffix: "°" }),
            altitude: studioControl({ control: "number-field", label: "Altitude of the floor (y = 0)", value: [data, "altitude"], min: -500, max: 9000, decimals: 2, suffix: "m" }),
            heading: { type: "number", label: "Turned from north (°)", value: [data, "heading"], min: 0, max: 360, step: 0.5 },
          },
        },
        more: {
          type: "folder",
          label: "Time and ground",
          defaultOpen: true,
          children: {
            timeZone: studioControl({ control: "time-zone", label: "Time zone", value: [data, "timeZone"] }),
            heights: {
              type: "text",
              label: "Heights file",
              info: "Optional heights.json: lays the layers on the ground and counts hours of sun.",
              value: [data, "heights"],
            },
          },
        },
      },
    };
  }
}
