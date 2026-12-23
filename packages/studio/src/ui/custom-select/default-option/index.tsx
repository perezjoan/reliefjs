import { cn } from "../../../utils/cn";
import Icon from "../../icon";

export function DefaultOption({ data, close, selected, setSelectedOption }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={Boolean(selected)}
      className={cn(
        "js-prevent-custom-select-close flex h-7 w-full min-w-0 shrink-0 items-center gap-1.5 rounded-studio-sm pl-1.5 pr-2 text-left hover:bg-studio-hover",
        selected && "text-studio-cyan",
      )}
      onClick={() => {
        setSelectedOption(data);
        close();
      }}
    >
      <Icon id="check" size={14} className={cn("pointer-events-none shrink-0", !selected && "opacity-0")} />
      <span className="pointer-events-none truncate">
        {typeof data.label === "function" ? data.label?.() : data.label}
      </span>
    </button>
  );
}
