import React from "react";
import { classes } from "../../../../utils/classes";
import { Picture } from "../../../../ui/picture";
import { ownPicture } from "../../../../ui/icon/icon-picture";

export interface Choice {
  label: string;
  image?: string | null;
  color?: string | null;
  selected: boolean;
  onClick: () => void;
}

/** One choice out of many: small pictures or colours when there are any, plain buttons otherwise. */
export function ChoiceGrid({
  choices,
  label,
  fit = "cover",
  aspectRatio,
}: {
  choices: Choice[];
  label?: string;
  fit?: "cover" | "contain" | "fill" | "none" | "scale-down";
  aspectRatio?: number | string | null;
}) {
  const hasPictures = choices.some((it) => ownPicture(it.image) || it.color);

  return (
    <div role="group" aria-label={label} className={classes("grid gap-1", hasPictures ? "grid-cols-3" : "grid-cols-2")}>
      {choices.map((choice, i) => (
        <button
          key={`${choice.label}-${i}`}
          type="button"
          title={choice.label}
          aria-pressed={choice.selected}
          onClick={choice.onClick}
          className={classes(
            "min-w-0 overflow-hidden rounded-studio-sm border text-[11px] leading-[14px]",
            choice.selected
              ? "border-studio-cyan bg-studio-raised text-studio-text"
              : "border-studio-line bg-studio-field text-studio-muted hover:border-studio-line-strong hover:text-studio-text",
          )}
        >
          {hasPictures && (
            <span
              className="block w-full border-b border-studio-line"
              style={{ aspectRatio: aspectRatio || 1.4, background: choice.color ?? undefined }}
            >
              {!choice.color && <Picture src={choice.image} fit={fit} iconSize={18} />}
            </span>
          )}
          <span className="block truncate px-1.5 py-1.5">{choice.label}</span>
        </button>
      ))}
    </div>
  );
}
