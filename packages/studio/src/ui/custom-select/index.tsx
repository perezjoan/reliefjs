import { useState, useCallback, useEffect, useRef } from "react";

import { cn } from "../../utils/cn";
import Icon from "../icon";
import { useCustomSelect } from "../../hooks/use-custom-select";

export const DEFAULT_OPTIONS_WIDTH = 258;

export function CustomSelect({
  options,
  optionsWidth = DEFAULT_OPTIONS_WIDTH,
  selectedOption,
  setSelectedOption,
  disabled = false,
  defaultLabel = "Select an option",
}) {
  const container = useRef(null);

  const [collapsed, setCollapsed] = useState(true);

  const {
    customSelectOptions,
    currentCustomSelect,
    setCustomSelectOptions,
    setCurrentCustomSelect,
    setCustomSelectedOptionFunc,
    setCustomSelectedOption,
    setCustomSelectOptionsWidth,
  } = useCustomSelect();

  useEffect(() => {
    if (!collapsed) {
      setCustomSelectedOptionFunc(setSelectedOption);
      setCustomSelectedOption(selectedOption);
      setCustomSelectOptions(options);
      setCurrentCustomSelect(container.current);
      setCustomSelectOptionsWidth(optionsWidth || DEFAULT_OPTIONS_WIDTH);
    } else {
      setCustomSelectOptions(null);
      setCurrentCustomSelect(null);
      setCustomSelectedOptionFunc(null);
      setCustomSelectOptionsWidth(DEFAULT_OPTIONS_WIDTH);
    }
  }, [collapsed]);

  useEffect(() => {
    if (!customSelectOptions) {
      setCollapsed(true);
    }
  }, [customSelectOptions]);

  const onKeyDown = useCallback((e) => {
    if (e.keyCode === 27) {
      setCollapsed(true);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div
      ref={container}
      className={cn(
        "inline-flex relative w-full",
        "custom-select-wrapper",
        "js-prevent-custom-select-close"
      )}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={!collapsed}
        disabled={disabled}
        className="custom-select-input js-prevent-custom-select-close flex h-7 w-full items-center gap-2 rounded-studio border border-studio-line bg-studio-field pl-2 pr-1.5 text-left text-[12px] leading-[16px] text-studio-text hover:border-studio-line-strong disabled:opacity-50"
        onClick={() => {
          setCollapsed(!collapsed);
        }}
      >
        <span className="pointer-events-none min-w-0 flex-1 truncate">
          {(typeof selectedOption?.label === "function"
            ? selectedOption?.label?.()
            : selectedOption?.label) || defaultLabel}
        </span>

        <Icon id="chevron-bottom" size={14} className="pointer-events-none text-studio-muted" />
      </button>
    </div>
  );
}
