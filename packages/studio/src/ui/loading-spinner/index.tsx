import React from "react";
import { cn } from "../../utils/cn";

export function LoadingSpinner({ width = 28, height = 28, className = "" }) {
  return (
    <div role="status" aria-label="Loading" className={cn("loading-spinner flex h-full w-full items-center justify-center", className)}>
      <svg
        viewBox="0 0 24 24"
        width={width}
        height={height}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        aria-hidden="true"
        className="animate-spin"
      >
        <circle cx="12" cy="12" r="9" className="stroke-studio-line" />
        <path d="M12 3a9 9 0 019 9" className="stroke-studio-cyan" />
      </svg>
    </div>
  );
}
