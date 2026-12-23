import { useState } from "react";
import type { FeaturePickedEvent } from "@reliefjs/engine-edit/selection/feature-picker";
import { useContentTab } from "../contexts/content-tab-context";
import { useWorldEvent } from "../hooks/use-world-event";
import { useLiveValue } from "../hooks/use-live-value";
import Icon from "../ui/icon";
import { EngineFacade } from "../utils/engine-api";
import { classes } from "../utils/classes";

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** The values of the feature that was clicked in a data layer. */
export function FeatureValues() {
  const [picked, setPicked] = useState<FeaturePickedEvent | null>(null);
  const { rightBarWidth } = useContentTab();

  useWorldEvent(EngineFacade.Events.FEATURE_PICKED, (event: FeaturePickedEvent) => {
    setPicked(event.pick ? event : null);
  });

  // gone when the layer is deleted, hidden or shows another file
  const table = useLiveValue(() => (picked?.layer.parent && picked.layer.data.visible !== false ? picked.layer.table : null));
  if (!picked || !table || table.features[picked.pick.feature]?.properties !== picked.pick.properties) return null;

  const { layer, pick } = picked;
  const used = [layer.data.property, layer.data.heightProperty];

  return (
    <section
      aria-label="Values of the feature"
      className="fixed z-[90] flex max-h-[min(360px,50vh)] w-[270px] flex-col overflow-hidden rounded-studio border border-studio-line-strong bg-studio-panel text-[12px] leading-[16px] text-studio-text"
      style={{ right: rightBarWidth + 12, bottom: "calc(var(--studio-bottom) + 12px)" }}
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-studio-line py-1 pl-3 pr-1">
        <h2 className="min-w-0 flex-1">
          <span className="block truncate font-semibold" title={pick.title}>{pick.title}</span>
          <span className="block truncate text-[11px] text-studio-muted">{layer.data.name || "Data layer"}</span>
        </h2>
        <button
          type="button"
          className="studio-tool studio-tool-small"
          title="Close"
          aria-label="Close the values"
          onClick={() => setPicked(null)}
        >
          <Icon id="close" size={16} />
        </button>
      </header>
      <div className="min-h-0 overflow-y-auto" tabIndex={0}>
        <table className="w-full border-collapse">
          <tbody>
            {table.columns.map(({ name }) => (
              <tr key={name} className="border-b border-studio-line last:border-0">
                <th
                  scope="row"
                  className={classes(
                    "max-w-[110px] break-words py-1 pl-3 pr-2 text-left align-top font-normal",
                    used.includes(name) ? "text-studio-cyan" : "text-studio-muted",
                  )}
                >
                  {name}
                </th>
                <td className="max-w-[150px] select-text break-words py-1 pr-3 text-right tabular-nums">{show(pick.properties[name])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
