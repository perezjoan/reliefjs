import React from "react";
import { classes } from "../../../utils/classes";

export interface TabItem {
  title: string;
  value: string;
  disabled?: boolean;
}

/** One choice out of a few, drawn as a line of joined buttons. */
export function Tab({
  items,
  currentTab,
  onChange,
}: {
  items: readonly TabItem[];
  currentTab: string;
  onChange: (value: any) => void;
}) {
  return (
    <div role="radiogroup" className="flex shrink-0 flex-wrap rounded-studio border border-studio-line bg-studio-field p-0.5">
      {items.map((item) => {
        const active = item.value === currentTab;

        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={classes(
              "h-6 flex-1 whitespace-nowrap rounded-studio-sm px-2 text-[12px] leading-[16px] disabled:opacity-50",
              active ? "bg-studio-hover text-studio-text" : "text-studio-muted hover:text-studio-text",
            )}
          >
            {item.title}
          </button>
        );
      })}
    </div>
  );
}
