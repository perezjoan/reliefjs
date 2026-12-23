import { forwardRef } from "react";

import { classes } from "../../utils/classes";
import { useContextualTip } from "../../hooks/use-contextual-tip";

type ScrollableSectionProps = {
  className?: string;
  children: React.ReactNode;
  onScroll?: (progress: number, element: HTMLElement) => void;
};

/** A list that scrolls inside its panel, with the scroll bar at the edge. */
export const ScrollableSection = forwardRef<HTMLDivElement, ScrollableSectionProps>(
  ({ children, onScroll, className = "" }, ref) => {
    const { setContextualTipContent } = useContextualTip();

    return (
      <div
        ref={ref}
        className={classes("scrollable-section relative -mx-2 flex min-h-0 max-h-full w-[calc(100%+16px)]", className)}
      >
        <div
          className="scrollable-wrapper flex max-h-full w-full flex-col overflow-y-auto overflow-x-hidden px-2 pb-2"
          onScroll={(e) => {
            const element = e.currentTarget;
            // a tip belongs to a place that has just moved
            setContextualTipContent(null);
            onScroll?.(element.scrollTop / Math.max(1, element.scrollHeight - element.offsetHeight), element);
          }}
        >
          {children}
        </div>
      </div>
    );
  },
);

ScrollableSection.displayName = "ScrollableSection";
