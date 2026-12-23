import React from "react";

import { classes } from "../../../../utils/classes";
import { clamp } from "../../../../utils/js";

const progressWidth = (value, min, max) => {
  return clamp(((value - min) * 100) / (max - min), 0, 100);
};

export interface NumberInputProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  onChange: (value: number, isProgress: boolean) => void;
}

function _NumberInput({
  min = 0,
  max = 100,
  step = 1,
  value = 0,
  onChange,
}: NumberInputProps) {
  // What is being typed. Null: the field shows the real value, so it follows undo.
  const [draft, setDraft] = React.useState<string | null>(null);

  const startValueRef = React.useRef(value);

  const parseInput = (input: string | number): number | null => {
    const text = String(input).trim().replace(",", ".");
    const parsedValue = text === "" ? NaN : Number(text);
    return Number.isFinite(parsedValue) ? clamp(parsedValue, min, max) : null;
  };

  /** Not a number: back to the value from before. */
  const commit = () => {
    if (draft == null) return;
    const newValue = parseInput(draft) ?? startValueRef.current;
    setDraft(null);
    onChange(newValue, false);
  };

  const type = (text: string) => {
    if (draft == null) startValueRef.current = value;
    setDraft(text);
    const newValue = parseInput(text);
    if (newValue != null) onChange(newValue, true);
  };

  const nudge = (by: number) => {
    const from = (draft == null ? null : parseInput(draft)) ?? value;
    type(String(clamp(Number((from + by).toFixed(6)), min, max)));
  };

  const progress = progressWidth(value, min, max);

  const style = {
    background: `linear-gradient(to right, var(--color-studio-line-strong) 0%, var(--color-studio-line-strong) ${progress}%, transparent ${progress}%, transparent 100%)`,
  };

  return (
    <div className="w-full h-[28px] flex items-center relative overflow-hidden">
      <input
        data-noundo={true}
        className="w-[62px] h-full rounded-studio bg-studio-field flex-shrink-0 outline-none mr-1 border border-studio-line hover:border-studio-line-strong focus:border-studio-accent text-left p-1 px-[9px] text-studio-text text-[12px] font-normal leading-[15px] transition-colors duration-200 ease-out-quad focus:text-studio-text [-webkit-appearance:textfield] [appearance:textfield] [-moz-appearance:textfield] [&::-webkit-outer-spin-button]:[-webkit-appearance:none] [&::-webkit-outer-spin-button]:m-0 [&::-webkit-inner-spin-button]:[-webkit-appearance:none] [&::-webkit-inner-spin-button]:m-0 [&[type=number]]:[-moz-appearance:textfield]"
        type="text"
        inputMode="decimal"
        pattern="[0-9]*[.,]?[0-9]*"
        onChange={(e) => type(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            if (draft == null) return;
            setDraft(null);
            onChange(startValueRef.current, false);
          } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            nudge(e.key === "ArrowUp" ? step : -step);
          }
        }}
        value={draft ?? value}
        style={{ left: `${progress}%` }}
      />

      <div className="relative flex-grow flex border border-studio-line bg-studio-field rounded-studio overflow-hidden">
        <input
          data-noundo={true}
          className="[-webkit-appearance:none] [-moz-appearance:none] [appearance:none] outline-0 p-0 w-full h-[26px] m-0 cursor-pointer rounded-studio-sm border-0 bg-none [&::-webkit-slider-thumb]:[-webkit-appearance:none] [&::-webkit-slider-thumb]:[appearance:none] [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:h-0 [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:[appearance:none] [&::-moz-range-thumb]:w-0 [&::-moz-range-thumb]:h-0 [&::-moz-range-thumb]:cursor-pointer [&:active~.number-input-background_.number-input-thumb]:text-studio-text"
          type="range"
          aria-label="Value"
          style={style}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => type(e.target.value)}
          onMouseUp={commit}
          onTouchEnd={commit}
          onKeyUp={commit}
          onBlur={commit}
        />

        <span className="number-input-background absolute top-0 left-4 rounded-studio-sm w-full pointer-events-none h-full block">
          <span
            className="number-input-thumb h-[18px] w-[3px] bg-studio-text rounded transition-colors duration-200 ease-out-quad absolute top-1 pointer-events-none flex items-center justify-center -translate-x-[25px]"
            style={{ left: `${progress}%` }}
          />
        </span>
      </div>
    </div>
  );
}

export const NumberInput = React.memo(_NumberInput);
