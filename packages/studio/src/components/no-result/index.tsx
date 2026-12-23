import React from "react";
import { classes } from "../../utils/classes";

const layoutStyles = { m: "py-9 px-5", fill: "pt-5 px-5 pb-16 grow justify-center" };

export function NoResult({ layout = "m", children }: { layout?: keyof typeof layoutStyles; children: React.ReactNode }) {
  return (
    <div
      className={classes(
        "no-result flex w-full flex-col gap-4 text-center text-[13px] leading-[19px] text-studio-muted",
        layoutStyles[layout],
      )}
    >
      {children}
    </div>
  );
}
