import { useId, useState } from "react";
import { cn } from "../../utils/cn";
import Icon from "../icon";

export interface SearchInputProps {
  value?: string;
  className?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
}

export function SearchInput({
  value = "",
  onChange,
  className = "",
  placeholder = "Search",
}: SearchInputProps) {
  const [text, setText] = useState(value ?? "");
  const id = useId();

  const change = (next: string) => {
    setText(next);
    onChange?.(next);
  };

  return (
    <div
      className={cn(
        "relative flex h-7 w-full shrink-0 items-center gap-2 rounded-studio border border-studio-line bg-studio-field pl-2 text-studio-muted hover:border-studio-line-strong focus-within:border-studio-accent",
        className,
      )}
    >
      <Icon id="search" size={14} className="shrink-0" />

      <input
        id={`searchInput${id}`}
        name="searchInput"
        type="text"
        aria-label={placeholder}
        autoComplete="off"
        value={text}
        className="h-full min-w-0 flex-1 border-none bg-transparent text-[12px] leading-[16px] text-studio-text outline-none placeholder:text-studio-muted"
        placeholder={placeholder}
        onChange={(e) => change(e.target.value)}
      />

      {text && (
        <button
          type="button"
          title="Clear"
          aria-label="Clear the search"
          className="flex h-full w-7 shrink-0 items-center justify-center hover:text-studio-text"
          onClick={() => change("")}
        >
          <Icon id="close" size={14} />
        </button>
      )}
    </div>
  );
}
