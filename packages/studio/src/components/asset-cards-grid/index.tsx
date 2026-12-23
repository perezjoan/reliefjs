import React from "react";
import { classes } from "../../utils/classes";
import { ScrollableSection } from "../scrollable-section";

/** "square": picture cards. "rows": icon and name, two next to each other. */
export function AssetCardsGrid({
  display = "square",
  skipScrollableSection = false,
  children,
  className = "",
}: {
  display?: "square" | "rows";
  skipScrollableSection?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const grid = (
    <div
      className={classes(
        "asset-cards-grid grid w-full gap-1.5",
        display === "square"
          ? "grid-cols-[repeat(auto-fill,minmax(66px,1fr))]"
          : "grid-cols-[repeat(auto-fill,minmax(94px,1fr))]",
        className,
      )}
    >
      {children}
    </div>
  );

  return skipScrollableSection ? grid : <ScrollableSection>{grid}</ScrollableSection>;
}
