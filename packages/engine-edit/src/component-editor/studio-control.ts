import type { GuiCommonProps, GuiDescriptor, GuiValue } from "@reliefjs/engine/space/gui-types";

/**
 * A control drawn by the studio for one kind of editor (colour ramp, legend,
 * day with sunrise and sunset, ...), beside the general ones of gui-types.
 */
export interface StudioControlDescriptor extends Omit<GuiCommonProps, "type"> {
  type: "studio";
  control: "ramp" | "legend" | "layer-status" | "number-field" | "time-zone" | "day" | "date";
  value?: GuiValue;
  min?: number;
  max?: number;
  decimals?: number;
  suffix?: string;
  onChange?: (value: any, isProgress?: boolean) => void;
}

/** The gui tree is typed with the general controls only. */
export function studioControl(config: Omit<StudioControlDescriptor, "type">): GuiDescriptor {
  return { type: "studio", ...config } as unknown as GuiDescriptor;
}
