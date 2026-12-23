import React, { memo } from "react";
import { classes } from "../../utils/classes";
import { ICONS } from "./icon-paths";

export type { IconId } from "./icon-paths";

export interface IconProps extends Omit<React.SVGAttributes<SVGElement>, "id"> {
  id: string;
  size?: number;
}

function _Icon({ id, size, width, height, className = "", ...props }: IconProps) {
  // callers give the box of the glyph; the drawing itself is always square
  const px = size ?? Math.max(Number(width) || 0, Number(height) || 0, 14);

  return (
    <svg
      viewBox="0 0 24 24"
      width={px}
      height={px}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={classes("icon", `icon--${id}`, className)}
      {...props}
    >
      {ICONS[id as keyof typeof ICONS] ?? ICONS.model}
    </svg>
  );
}

_Icon.displayName = "Icon";

export const Icon = memo(_Icon);

export default Icon;
