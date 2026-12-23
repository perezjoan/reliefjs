import React, { useRef } from "react";

interface ResizeHandleProps {
  axis: "x" | "y";
  label: string;
  /** Size at the start of the drag; the new size is this plus the movement. */
  size: number;
  min: number;
  max: number;
  /** -1 when the panel grows against the direction of the axis. */
  direction?: 1 | -1;
  onResize: (size: number) => void;
  style?: React.CSSProperties;
}

/** A panel edge that can be dragged, or moved with the arrow keys. */
export function ResizeHandle({ axis, label, size, min, max, direction = 1, onResize, style }: ResizeHandleProps) {
  const start = useRef<{ at: number; size: number } | null>(null);

  const apply = (value: number) => onResize(Math.round(Math.min(Math.max(value, min), Math.max(min, max))));

  return (
    <button
      type="button"
      role="separator"
      aria-label={label}
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      aria-valuenow={Math.round(size)}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(Math.max(min, max))}
      className={`studio-resize-${axis}`}
      style={style}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { at: axis === "x" ? e.clientX : e.clientY, size };
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const now = axis === "x" ? e.clientX : e.clientY;
        apply(start.current.size + (now - start.current.at) * direction);
      }}
      onPointerUp={() => {
        start.current = null;
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
      onKeyDown={(e) => {
        const steps: Record<string, number> =
          axis === "x" ? { ArrowLeft: -16, ArrowRight: 16 } : { ArrowUp: -16, ArrowDown: 16 };
        const step = steps[e.key];
        if (!step) return;
        e.preventDefault();
        e.stopPropagation();
        apply(size + step * direction);
      }}
    />
  );
}
