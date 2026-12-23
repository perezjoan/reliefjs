import React, { useId } from "react";

import { classes } from "../../../../utils/classes";
import Icon from "../../../../ui/icon";

export interface CheckboxProps {
  label: string;
  display?: "row" | "column";
  value: boolean;
  onChange: (value: boolean) => void;
}

function _Checkbox({ label, value, onChange }: CheckboxProps) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className="flex min-h-7 w-full cursor-pointer items-center justify-between gap-2 text-[12px] leading-[16px] text-studio-muted hover:text-studio-text"
    >
      <span className="min-w-0 truncate">{label}</span>
      <span className="relative size-4 shrink-0">
        <input
          data-noundo={true}
          id={id}
          type="checkbox"
          className="peer absolute inset-0 m-0 size-4 cursor-pointer opacity-0"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          className={classes(
            "pointer-events-none flex size-4 items-center justify-center rounded-studio-sm border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-studio-cyan",
            value ? "border-studio-accent bg-studio-accent text-studio-on-accent" : "border-studio-line-strong bg-studio-field",
          )}
        >
          {value && <Icon id="check" size={14} strokeWidth={2.5} />}
        </span>
      </span>
    </label>
  );
}

export const Checkbox = React.memo(_Checkbox);
