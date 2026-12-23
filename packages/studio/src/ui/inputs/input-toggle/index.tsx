import React from "react";
import { cn } from "../../../utils/cn";

/** An on/off switch with its label. */
export function InputToggle({
  label,
  value,
  name,
  onChange,
  className = "",
}: {
  label: React.ReactNode;
  value: boolean;
  name: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex min-h-8 w-full cursor-pointer items-center justify-between gap-3 text-[13px] leading-[18px] text-studio-text",
        className,
      )}
    >
      {label}
      <span className="relative h-4 w-8 shrink-0">
        <input
          data-noundo={true}
          type="checkbox"
          role="switch"
          name={name}
          className="peer absolute inset-0 m-0 h-4 w-8 cursor-pointer opacity-0"
          defaultChecked={value}
          onChange={onChange}
        />
        <span
          className={cn(
            "pointer-events-none block h-4 w-8 rounded-full border border-studio-line-strong bg-studio-field transition-colors duration-100",
            "before:absolute before:left-[3px] before:top-[3px] before:size-2.5 before:rounded-full before:bg-studio-muted before:transition-transform before:duration-100 before:content-['']",
            "peer-checked:border-studio-accent peer-checked:bg-studio-accent peer-checked:before:translate-x-4 peer-checked:before:bg-studio-on-accent",
            "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-studio-cyan",
          )}
        />
      </span>
    </label>
  );
}
