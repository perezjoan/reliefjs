import React, { useId } from "react";
import Icon from "../../icon";
import { cn } from "../../../utils/cn";

export interface InputBaseProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  type?: "text" | "email" | "password";
  /** true, or the text to show below the field. */
  hasError?: boolean | string;
  onChange?: (value: any) => void;
}

/** A labelled text field with room for an error below it. */
export function InputBase({
  className,
  id,
  label,
  type = "text",
  hasError,
  onChange,
  children,
  ...rest
}: InputBaseProps) {
  const ownId = useId();
  const fieldId = id ?? ownId;

  return (
    <div className={cn("relative flex w-full flex-col gap-1.5", className)}>
      <label htmlFor={fieldId} className="studio-label">
        {label}
      </label>
      <input
        id={fieldId}
        type={type}
        aria-invalid={Boolean(hasError)}
        className={cn(
          "input-base h-9 w-full rounded-studio border bg-studio-field px-2.5 text-[13px] leading-[18px] text-studio-text outline-none placeholder:text-studio-faint focus:border-studio-accent disabled:opacity-50",
          hasError ? "border-studio-error" : "border-studio-line-strong",
        )}
        onChange={(e) => onChange?.(e.target.value)}
        {...rest}
      />
      {hasError && (
        <p role="alert" className="flex items-center gap-1.5 text-[12px] leading-[16px] text-studio-error">
          <Icon id="warning" size={14} />
          {typeof hasError === "string" ? hasError : "This is not right."}
        </p>
      )}
      {children}
    </div>
  );
}
