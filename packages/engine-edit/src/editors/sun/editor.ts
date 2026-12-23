import { Component3DEditor } from "../../component-editor/ui-editor";
import { studioControl } from "../../component-editor/studio-control";
import type { SunComponent } from "@reliefjs/engine/space/components/sun/sun-component";
import type { GuiGroupDescriptor } from "@reliefjs/engine/space/gui-types";

/** @internal */
export class SunEditor extends Component3DEditor<SunComponent> {
  defaultColliderUI = false;

  getGUI(): GuiGroupDescriptor {
    const { data } = this;

    return {
      type: "group",
      children: {
        moment: {
          type: "folder",
          label: "Date and time",
          defaultOpen: true,
          children: {
            date: studioControl({ control: "date", label: "Date", value: [data, "date"] }),
            time: studioControl({ control: "day", label: "Time", value: [data, "time"] }),
            speed: { type: "number", label: "Speed (hours per second)", value: [data, "speed"], min: 0.05, max: 6, step: 0.05 },
          },
        },
        look: {
          type: "folder",
          label: "Light",
          defaultOpen: true,
          children: {
            shadows: { type: "checkbox", label: "Shadows", value: [data, "shadows"] },
            sky: { type: "checkbox", label: "Sky follows the sun", value: [data, "sky"] },
          },
        },
      },
    };
  }
}
