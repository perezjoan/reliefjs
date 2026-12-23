import React from "react";

import { classes } from "../../../../utils/classes";
import Icon from "../../../../ui/icon";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  type?: string;
  error?: string;
}

export const Input = ({
  type = "text",
  error = null,
  onChange = null,
  innerRef = null,
  ...rest
}) => {
  const change = (e) => onChange(e.currentTarget.value);
  return (
    <div
      className={classes(
        "flex flex-col justify-center gap-1.5 min-w-0 mb-3",
        "input"
      )}
    >
      <input
        type={type}
        onChange={change}
        ref={innerRef}
        className={classes(
          "w-full relative rounded-studio outline-none h-7 px-2",
          "text-studio-text text-[12px] leading-[16px]",
          "flex items-center justify-start gap-2 border border-studio-line bg-studio-field",
          "transition-colors duration-300 ease-out-quad",
          "[&_.icon]:text-studio-faint [&_.icon]:transition-colors [&_.icon]:duration-300 [&_.icon]:ease-out-quad",
          "hover:bg-studio-raised hover:outline-none",
          "focus-within:bg-studio-raised focus-within:outline-none",
          "focus:outline-none",
          error && "border-studio-error"
        )}
        {...rest}
      />

      {error && (
        <p className="text-studio-error px-[13px] text-[13px] leading-[1.17] inline-flex items-center [&_.icon]:mr-[7px]">
          <Icon id="warning" width={12} height={12} />
          {error}
        </p>
      )}
    </div>
  );
};
