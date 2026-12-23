import { RAMPS, rampColors, type RampName } from "@reliefjs/engine/geo/classes";
import type { StudioControlDescriptor } from "@reliefjs/engine-edit/component-editor/studio-control";
import type { DataLayerComponent } from "@reliefjs/engine/space/components/data-layer/data-layer-component";
import { useLiveValue } from "../../../../hooks/use-live-value";
import { classes } from "../../../../utils/classes";
import { useEditorService } from "../../../../contexts/editor-service-context";
import { UploadInput } from "../../../upload-input";
import { useDispatcher } from "../../dispatcher";
import { useInput } from "../../use-input";

const RAMP_NAMES: Record<RampName, string> = {
  viridis: "Viridis",
  blues: "Blues",
  heat: "Heat",
  greens: "Greens",
  diverging: "Diverging",
  categories: "Categories",
};

function useLayer() {
  return useDispatcher().component as unknown as DataLayerComponent;
}

/** The colour ramps as strips. */
export function RampPicker({ config }: { config: StudioControlDescriptor }) {
  const { value, onChange } = useInput({ source: config.value, onChange: config.onChange });
  const count = useLayer().data.classes ?? 5;

  return (
    <div role="radiogroup" aria-label="Colours" className="grid grid-cols-2 gap-1.5">
      {(Object.keys(RAMPS) as RampName[]).map((name) => {
        const selected = (value || "viridis") === name;
        const colors = rampColors(name, name === "categories" ? RAMPS.categories.length : count);

        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={selected}
            className={classes(
              "rounded-studio border p-1 text-left text-[11px] leading-[14px] hover:bg-studio-hover",
              selected ? "border-studio-cyan bg-studio-raised text-studio-text" : "border-studio-line text-studio-muted",
            )}
            onClick={() => onChange(name, false)}
          >
            <span className="mb-1 flex h-3 overflow-hidden rounded-[2px]" aria-hidden="true">
              {colors.map((color, i) => (
                <span key={i} className="flex-1" style={{ background: color }} />
              ))}
            </span>
            {RAMP_NAMES[name]}
          </button>
        );
      })}
    </div>
  );
}

/** The legend as players see it. */
export function LegendPreview() {
  const layer = useLayer();
  const legend = useLiveValue(() => layer.legend);

  if (!layer.table || legend.entries.length === 0) {
    return <p className="text-[12px] leading-[16px] text-studio-faint">Nothing to show yet.</p>;
  }

  return (
    <div className="rounded-studio border border-studio-line bg-studio-field p-2 text-[12px] leading-[16px]">
      <div className="mb-1.5 break-words font-semibold text-studio-text">
        {legend.title}
        {legend.unit && <span className="font-normal text-studio-muted"> ({legend.unit})</span>}
      </div>
      <ul className="space-y-1">
        {legend.entries.map((entry, i) => (
          <li key={i} className="flex items-center gap-2 text-studio-text">
            <span aria-hidden="true" className="h-3 w-5 shrink-0 rounded-[2px]" style={{ background: entry.color }} />
            <span className="min-w-0 break-words tabular-nums">{entry.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const plural = (count: number, word: string) => `${count.toLocaleString("en-US")} ${word}${count === 1 ? "" : "s"}`;

/** What the file holds, or why it is not shown. */
export function LayerStatus() {
  const layer = useLayer();
  const error = useLiveValue(() => layer.error);
  const table = useLiveValue(() => layer.table);
  const { editor } = useEditorService();
  const { url } = layer.data;

  if (error) {
    return (
      <p role="alert" className="py-1 text-[12px] leading-[17px] text-studio-error">
        {error}
      </p>
    );
  }

  if (!url) {
    return (
      <UploadInput
        className="my-1"
        withBorder={true}
        hasFile={null}
        accept=".geojson,.json,.csv,.tsv,.txt"
        acceptLabel=".geojson .json .csv"
        onUpload={(file) => editor.addDataFile(file, layer.data.id)}
      />
    );
  }

  return (
    <p className="py-1 text-[12px] leading-[17px] text-studio-muted">
      {table
        ? `${plural(table.count, "feature")}, ${plural(table.columns.length, "column")}. Click a feature in the view to see its values.`
        : "Reading the file..."}
    </p>
  );
}
