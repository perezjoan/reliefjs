import React, { useEffect, useState } from "react";
import { cn } from "../utils/cn";
import { Icon } from "./icon";
import { ownPicture } from "./icon/icon-picture";

export interface PictureProps {
  src?: string | null;
  /** Line icon shown when there is no picture or it cannot be loaded. */
  icon?: string;
  iconSize?: number;
  alt?: string;
  fit?: "cover" | "contain" | "fill" | "none" | "scale-down";
  className?: string;
}

/** A picture that fills its box, or a line icon in its place. */
export function Picture({ src, icon = "image", iconSize = 22, alt = "", fit = "cover", className }: PictureProps) {
  const url = ownPicture(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [url]);

  return (
    <span
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden text-studio-muted",
        className,
      )}
    >
      {url && !failed ? (
        <img
          src={url}
          alt={alt}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
          className="absolute inset-0 block h-full w-full"
          style={{ objectFit: fit }}
        />
      ) : (
        <Icon id={icon} size={iconSize} />
      )}
    </span>
  );
}
