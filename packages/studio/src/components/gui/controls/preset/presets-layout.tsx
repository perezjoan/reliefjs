import { useAllPresets } from "../../use-presets";
import { ChoiceGrid } from "../shared/choice-grid";

export function PresetsLayout({ items, source, onChange, objectFit }) {
  const { presets } = useAllPresets({
    configs: items,
    source: source,
    onChange: onChange,
  });

  return (
    <ChoiceGrid
      fit={objectFit}
      choices={presets.map((preset, i) => {
        const color = items[i]?.data?.color;

        return {
          label: preset.label,
          image: preset.image,
          color: typeof color === "string" ? color : null,
          selected: Boolean(preset.selected),
          onClick: preset.onClick,
        };
      })}
    />
  );
}
