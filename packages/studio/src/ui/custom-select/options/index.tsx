import { useEffect, useRef } from "react";
import { Button } from "../button";
import { DefaultOption } from "../default-option";
import { useCustomSelect } from "../../../hooks/use-custom-select";

import { DEFAULT_OPTIONS_WIDTH } from "../index";

function getDefaultSelectedOption(data, value) {
  //
  if (Array.isArray(data)) {
    return data.find((option) => option?.value === value);
  }
  return data?.value == value;
}

export function CustomSelectOptions({
  currentCustomSelect,
  selectedOption,
  options,
  setSelectedOption,
}) {
  const container = useRef(null);

  const {
    customSelectOptionsWidth,
    customSelectedOption,
    setCustomSelectOptions,
    setCurrentCustomSelect,
    setCustomSelectedOptionFunc,
    setCustomSelectOptionsWidth,
  } = useCustomSelect();

  const close = () => {
    if (options) {
      setCustomSelectOptions(null);
      setCurrentCustomSelect(null);
      setCustomSelectedOptionFunc(null);
      setCustomSelectOptionsWidth(DEFAULT_OPTIONS_WIDTH);
    }
  };

  const onWindowClick = (e) => {
    if (
      !e.target ||
      !e.target.classList.contains("js-prevent-custom-select-close")
    ) {
      close();
    }
  };

  const positionBox = () => {
    const rect = currentCustomSelect.getBoundingClientRect();
    const rectContainer = container.current.getBoundingClientRect();

    // below the field when there is room, else as low as it fits
    const top = Math.max(4, Math.min(rect.bottom + 2, window.innerHeight - rectContainer.height - 4));
    let left = rect.left;
    const right = left + customSelectOptionsWidth;

    if (left < 0) {
      left = 0;
    }

    if (right > window.innerWidth) {
      left = window.innerWidth - customSelectOptionsWidth;
    }

    Object.assign(container.current.style, {
      top: `${top}px`,
      left: `${left}px`,
    });
  };

  const onResize = () => {
    positionBox();
  };

  useEffect(() => {
    if (currentCustomSelect) {
      positionBox();
    }

    if (options && currentCustomSelect) {
      window.addEventListener("click", onWindowClick);
      window.addEventListener("resize", onResize);
    }

    return () => {
      window.removeEventListener("click", onWindowClick);
      window.removeEventListener("resize", onResize);
    };
  }, [currentCustomSelect]);

  return (
    <div
      ref={container}
      role="listbox"
      className="studio-float js-prevent-custom-select-close fixed left-0 top-0 z-[1000] flex max-h-[60vh] min-w-0 flex-col overflow-auto rounded-studio border border-studio-line-strong bg-studio-panel p-1 text-[12px] leading-[16px] text-studio-text"
      style={{ width: `${customSelectOptionsWidth}px` }}
    >
      {options.map((option, index) => {
        if (option.type === "button") {
          return (
            <Button
              key={`CS-Opt-Btn-${option.value}-${index}`}
              close={close}
              data={option}
            />
          );
        } else {
          return (
            <DefaultOption
              close={close}
              data={option}
              key={`CS-Opt${option.value}-${index}`}
              setSelectedOption={setSelectedOption}
              selected={getDefaultSelectedOption(selectedOption, option?.value)}
            />
          );
        }
      })}
    </div>
  );
}
