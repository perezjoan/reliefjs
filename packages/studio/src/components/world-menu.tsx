import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import type { WorldList } from "../actions/worlds";
import { studioUrl } from "../services/current-world";
import { Icon } from "../ui/icon";
import { classes } from "../utils/classes";

export const WorldsContext = createContext<WorldList>({ worlds: [], current: null, unknown: false });

/** Name of the world being edited, with a menu of the other ones. */
export function WorldMenu() {
  const { worlds, current } = useContext(WorldsContext);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    root.current?.querySelector<HTMLElement>("[aria-current]")?.focus();
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  if (!current) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    e.stopPropagation();

    if (e.key === "Escape") {
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = [...root.current!.querySelectorAll<HTMLElement>("[role=menuitem]")];
      const at = items.indexOf(document.activeElement as HTMLElement);
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    }
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        className="studio-tool max-w-[200px]"
        title={`World: ${current.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={worlds.length < 2}
        onClick={() => setOpen(!open)}
      >
        <span className="truncate">{current.title}</span>
        {worlds.length > 1 && <Icon id="chevron-bottom" size={14} />}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Worlds"
          className="absolute left-0 top-[calc(100%+4px)] min-w-[220px] max-w-[320px] rounded-studio border border-studio-line-strong bg-studio-panel p-1"
        >
          {worlds.map((world) => {
            const active = world.id === current.id;
            return (
              <a
                key={world.id}
                role="menuitem"
                href={studioUrl(world.id)}
                aria-current={active || undefined}
                onClick={(e) => {
                  if (!active) return;
                  e.preventDefault();
                  setOpen(false);
                }}
                className={classes(
                  "flex h-8 items-center gap-2 rounded-studio-sm px-2 text-[13px] leading-[18px] no-underline hover:bg-studio-hover",
                  active ? "text-studio-cyan" : "text-studio-text",
                )}
              >
                <span className="w-[14px] shrink-0">{active && <Icon id="check" size={14} />}</span>
                <span className="truncate">{world.title}</span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
