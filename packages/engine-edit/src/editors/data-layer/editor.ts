import { Component3DEditor } from "../../component-editor/ui-editor";
import { studioControl } from "../../component-editor/studio-control";
import type { DataLayerComponent } from "@reliefjs/engine/space/components/data-layer/data-layer-component";
import type { GeoColumn } from "@reliefjs/engine/geo/table";
import type { GuiGroupDescriptor } from "@reliefjs/engine/space/gui-types";

const show = (value: number) =>
  // four digits stay plain: they are often years
  value.toLocaleString("en-US", { maximumFractionDigits: 2, useGrouping: Math.abs(value) >= 10000 });

/** "height · 3 – 41.5" or "use · 8 values" */
function columnLabel(column: GeoColumn): string {
  if (column.type === "number") return `${column.name} · ${show(column.min)} – ${show(column.max)}`;
  const count = column.values?.length ?? 0;
  return `${column.name} · ${count >= 50 ? "50+" : count} ${count === 1 ? "value" : "values"}`;
}

/** @internal */
export class DataLayerEditor extends Component3DEditor<DataLayerComponent> {
  defaultColliderUI = false;

  private _waitingFor: Promise<void> | null = null;

  /** The column lists are known once the file is read: draw the panel again then. */
  private refreshWhenLoaded() {
    const { loaded } = this.component;
    if (loaded === this._waitingFor) return;
    this._waitingFor = loaded;
    loaded.then(() => this.updateUI());
  }

  private get column(): GeoColumn | undefined {
    return this.component.table?.columns.find((it) => it.name === this.data.property);
  }

  private columnItems(none: string, type?: GeoColumn["type"], current?: string) {
    const columns = this.component.table?.columns ?? [];
    const items = columns
      .filter((it) => !type || it.type === type)
      .map((it) => ({ id: it.name, name: columnLabel(it) }));
    // A column the file does not have (any more) stays visible instead of looking like "none".
    if (current && !items.some((it) => it.id === current)) {
      items.push({ id: current, name: this.component.table ? `${current} · not in the file` : current });
    }
    return [{ id: "", name: none }, ...items];
  }

  getGUI(): GuiGroupDescriptor {
    this.refreshWhenLoaded();

    const { data } = this;
    const byColumn = Boolean(data.property);
    const steps = byColumn && this.column?.type !== "text" && data.method !== "category";

    return {
      type: "group",
      children: {
        status: studioControl({ control: "layer-status", noLabel: true }),
        colour: {
          type: "folder",
          label: "Colour",
          defaultOpen: true,
          children: {
            property: {
              type: "select",
              label: "Column",
              value: [data, "property"],
              items: this.columnItems("One colour for all", undefined, data.property),
              onChange: (name: string, isProgress?: boolean) => {
                if (isProgress) return;
                // Words get one colour each, numbers a scale from low to high.
                const column = this.component.table?.columns.find((it) => it.name === name);
                if (column?.type === "text") {
                  data.method = "category";
                  data.ramp = "categories";
                } else if (column && data.method === "category") {
                  data.method = "quantile";
                  if (data.ramp === "categories") data.ramp = "viridis";
                }
              },
            },
            color: { type: "color", label: "Colour", value: [data, "color"], visible: () => !byColumn },
            ramp: studioControl({
              control: "ramp",
              label: "Colours",
              value: [data, "ramp"],
              visible: () => byColumn,
            }),
            method: {
              type: "select",
              label: "Classes",
              info: "Same count: as many features in each colour. Equal steps: the range cut in equal parts. Each value: one colour per value.",
              value: [data, "method"],
              visible: () => byColumn && this.column?.type !== "text",
              items: [
                { id: "quantile", name: "Same count" },
                { id: "equal", name: "Equal steps" },
                { id: "category", name: "Each value" },
              ],
            },
            classes: {
              type: "number",
              label: "Number of colours",
              value: [data, "classes"],
              min: 2,
              max: 9,
              step: 1,
              visible: () => steps,
            },
            unit: { type: "text", label: "Unit", value: [data, "unit"], visible: () => byColumn },
            legend: studioControl({ control: "legend", label: "Legend" }),
          },
        },
        height: {
          type: "folder",
          label: "Height",
          defaultOpen: true,
          children: {
            heightProperty: {
              type: "select",
              label: "Raised by",
              value: [data, "heightProperty"],
              items: this.columnItems("Nothing: flat", "number", data.heightProperty),
            },
            heightScale: {
              type: "number",
              label: "Height times",
              value: [data, "heightScale"],
              min: 0,
              max: 10,
              step: 0.1,
              visible: () => Boolean(data.heightProperty),
            },
            baseProperty: {
              type: "select",
              label: "Altitude of the bottom",
              value: [data, "baseProperty"],
              items: this.columnItems("On the ground", "number", data.baseProperty),
            },
          },
        },
        look: {
          type: "folder",
          label: "Display",
          defaultOpen: true,
          children: {
            visible: { type: "checkbox", label: "Visible", value: [data, "visible"] },
            opacity: { type: "number", label: "Opacity", value: [data, "opacity"], min: 0.05, max: 1, step: 0.05 },
            size: { type: "number", label: "Point size, line width (m)", value: [data, "size"], min: 0.1, max: 50, step: 0.1 },
            labelProperty: {
              type: "select",
              label: "Name of a feature",
              value: [data, "labelProperty"],
              items: this.columnItems("Automatic", undefined, data.labelProperty),
            },
            replaces: {
              type: "select",
              label: "Hides while visible",
              info: "An object this layer stands in for, like the model of the same buildings.",
              value: [data, "replaces"],
              items: this.replaceItems(),
            },
          },
        },
      },
    };
  }

  private replaceItems() {
    const models = this.component.space?.components?.byType("model") ?? [];
    const items = models
      .filter((it) => it.isPersistent)
      .map((it) => ({ id: it.data.id, name: it.data.name || it.data.id }));
    const current = this.data.replaces;
    if (current && !items.some((it) => it.id === current)) items.push({ id: current, name: current });
    return [{ id: "", name: "Nothing" }, ...items];
  }
}
