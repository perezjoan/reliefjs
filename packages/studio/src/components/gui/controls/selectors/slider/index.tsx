import React from "react";
import { arePropsEqual, isEqual } from "../common";
import { ChoiceGrid } from "../../shared/choice-grid";

interface SliderProps {
  nullable: boolean;
  value: any;
  items: any[];
  onChange: (value: any) => void;
  objectFit?: "cover" | "contain";
  aspectRatio?: number;
}

function _Slider({ value, items, onChange, objectFit = "contain", aspectRatio = null }: SliderProps) {
  return (
    <ChoiceGrid
      fit={objectFit}
      aspectRatio={aspectRatio}
      choices={items.map((item) => {
        const isObject = item != null && typeof item === "object";
        const selected = isEqual(value, item);

        return {
          label: String((isObject ? item.label || item.name : item) ?? ""),
          image: isObject ? item.image : null,
          selected,
          onClick: () => {
            if (selected) return;
            // a plain value is stored as the id of the item
            onChange(value == null || typeof value !== "object" ? (item?.id ?? item) : item);
          },
        };
      })}
    />
  );
}

export const Slider = React.memo(_Slider, arePropsEqual);
