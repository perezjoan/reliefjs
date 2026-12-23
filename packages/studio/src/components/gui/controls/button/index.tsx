import React from "react";

export interface ButtonProps {
  label: string;
  onAction: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
}

function _Button({ label, onAction, disabled = false }: ButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    onAction(e);
  };

  return (
    <div className="flex flex-1 w-full items-center justify-center">
      <button
        disabled={disabled}
        type="button"
        onClick={handleClick}
        className="flex w-full h-7 items-center justify-center rounded-studio border border-studio-line-strong text-[12px] leading-[16px] text-studio-text hover:bg-studio-hover disabled:opacity-50"
      >
        {label ? label : null}
      </button>
    </div>
  );
}

export const Button = React.memo(_Button);
