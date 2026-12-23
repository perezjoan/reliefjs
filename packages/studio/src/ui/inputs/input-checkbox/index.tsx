import React from "react";
import { cn } from "../../../utils/cn";
import Icon from "../../icon";

export function InputCheckbox({
  label,
  name,
  disabled = false,
  defaultChecked,
  className = "",
  onChange,
}: {
  label: React.ReactNode;
  name: string;
  disabled?: boolean;
  defaultChecked?: boolean;
  className?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label
      className={cn(
        "flex min-h-8 w-full cursor-pointer items-center justify-between gap-3 text-[13px] leading-[18px] text-studio-text",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      {label}
      <span className="relative size-4 shrink-0">
        <input
          type="checkbox"
          name={name}
          className="peer absolute inset-0 m-0 size-4 cursor-pointer opacity-0"
          defaultChecked={defaultChecked}
          onChange={onChange}
          disabled={disabled}
        />
        <span className="pointer-events-none flex size-4 items-center justify-center rounded-studio-sm border border-studio-line-strong bg-studio-field text-studio-on-accent peer-checked:border-studio-accent peer-checked:bg-studio-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-studio-cyan [&_.icon]:opacity-0 peer-checked:[&_.icon]:opacity-100">
          <Icon id="check" size={14} strokeWidth={2.5} />
        </span>
      </span>
    </label>
  );
}
