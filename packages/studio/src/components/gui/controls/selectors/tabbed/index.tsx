import React from "react";
import { arePropsEqual, isEqual } from "../common";
import { classes } from "../../../../../utils/classes";


interface TabbedProps {
  nullable: boolean;
  value: any;
  items: any[];
  ui: any;
  onChange: (value: any) => void;
}

function _Tabbed({ nullable, value, items, ui, onChange }: TabbedProps) {
  //
  const handleToggle = (item) => {
    //
    if (value == null || typeof value != "object") {
      item = item?.id ?? item;
    }

    if (item !== value) {
      onChange(item);
    } else {
      //
      if (nullable) {
        onChange(null);
      }
    }
  };

  return (
    <div className={classes("flex items-center justify-between rounded-studio border border-studio-line bg-studio-field p-0.5")}>
      {items.map((item, index) => {
        //
        const isObject = typeof item === "object";

        const label = isObject ? item?.label || item?.name : item;
        const count = isObject ? item?.count : null;

        const active = isEqual(value, item);

        return (
          <button
            type="button"
            className={classes(
              "w-full border-none outline-none h-[22px] cursor-pointer flex items-center justify-center text-studio-muted text-center text-[12px] font-normal leading-[15px] rounded bg-transparent capitalize transition-[background-color,color] duration-200 ease-out-quad hover:text-studio-text",
              active && "opacity-100 !text-studio-text !bg-studio-hover"
            )}
            key={index}
            onClick={() => {
              handleToggle(item);
            }}
          >
            {label}
            {count != null && <i className="not-italic"> ({count})</i>}
          </button>
        );
      })}
    </div>
  );
}

export const Tabbed = React.memo(_Tabbed, arePropsEqual);
