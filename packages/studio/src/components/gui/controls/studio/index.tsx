import type { StudioControlDescriptor } from "@reliefjs/engine-edit/component-editor/studio-control";
import { DateField, DaySlider } from "./day";
import { LayerStatus, LegendPreview, RampPicker } from "./layer";
import { NumberField, TimeZoneField } from "./fields";

const CONTROLS: Record<StudioControlDescriptor["control"], React.ComponentType<{ config: StudioControlDescriptor }>> = {
  ramp: RampPicker,
  legend: LegendPreview,
  "layer-status": LayerStatus,
  "number-field": NumberField,
  "time-zone": TimeZoneField,
  day: DaySlider,
  date: DateField,
};

/** The controls of one kind of editor only, see StudioControlDescriptor. */
export function StudioControl({ config }: { config: StudioControlDescriptor }) {
  const Control = CONTROLS[config.control];
  return Control ? <Control config={config} /> : null;
}
