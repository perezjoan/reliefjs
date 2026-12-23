import React from "react";
import { classes } from "../../../../utils/classes";
import { Picture } from "../../../../ui/picture";

interface StaticImageProps {
  alt?: string;
  image: string;
  disabled: boolean;
  backgroundColor: string;
}

function _StaticImage({ alt = "", image, disabled, backgroundColor = "transparent" }: StaticImageProps) {
  return (
    <div
      className={classes(
        "relative h-[121px] w-full overflow-hidden rounded-studio border border-studio-line bg-studio-field",
        disabled && "opacity-50",
      )}
      style={{ backgroundColor }}
    >
      <Picture src={image} alt={alt} fit="contain" />
    </div>
  );
}

export const StaticImage = React.memo(_StaticImage);
