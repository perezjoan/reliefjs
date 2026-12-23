import { Component3DEditor } from "../../component-editor/ui-editor";
import type { StreetLifeComponent } from "@reliefjs/engine/space/components/street-life/street-life-component";
import type { GuiGroupDescriptor } from "@reliefjs/engine/space/gui-types";

/** @internal */
export class StreetLifeEditor extends Component3DEditor<StreetLifeComponent> {
  defaultColliderUI = false;

  getGUI(): GuiGroupDescriptor {
    const { data } = this;

    return {
      type: "group",
      children: {
        life: {
          type: "folder",
          label: "People and cars",
          defaultOpen: true,
          children: {
            visible: { type: "checkbox", label: "Shown", value: [data, "visible"] },
            amount: { type: "number", label: "Share shown", value: [data, "amount"], min: 0, max: 1, step: 0.05 },
            url: { type: "text", label: "Street life file", info: "Made by scripts/district/make-population.mjs.", value: [data, "url"] },
            withLayer: { type: "text", label: "Only with this layer", info: "Id of a data layer. Empty: always.", value: [data, "withLayer"] },
          },
        },
      },
    };
  }
}
