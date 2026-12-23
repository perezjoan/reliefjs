import React from "react";
import { classes } from "../../../utils/classes";

export interface TagProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

export function Tag({ label, active, onClick }: TagProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={classes(
        "h-6 whitespace-nowrap rounded-studio-sm border px-2 text-[11px] leading-[14px]",
        active
          ? "border-studio-cyan bg-studio-raised text-studio-cyan"
          : "border-studio-line text-studio-muted hover:border-studio-line-strong hover:text-studio-text",
      )}
    >
      {label}
    </button>
  );
}
