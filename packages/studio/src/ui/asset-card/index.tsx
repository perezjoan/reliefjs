import React, { useRef, useState } from "react";
import { cn } from "../../utils/cn";
import Tip from "../tip";
import { Icon } from "../icon";
import { Picture } from "../picture";

export interface AssetCardProps {
  /** Line icon for this asset, used when it has no picture of its own. */
  icon?: string;
  title: string;
  image?: string | null;
  editError?: string;
  editable?: boolean;
  selected?: boolean;
  disabled?: boolean;
  showTip?: boolean;
  tip?: any;
  tooltip?: string;
  setHideEditorUi?: (hide: boolean) => void;
  className?: string;
  action?: "edit" | "add";
  objectFit?: "cover" | "contain";
  /** "square": picture with the name under it. "row": icon and name on one line. */
  display?: "square" | "row";
  closeTip?: () => void;
  interactiveTip?: boolean;
  children?: React.ReactNode;

  //
  onDrag?: (e: React.DragEvent) => void;
  onClick?: (e: React.MouseEvent) => void;
  onRemove?: (e: React.MouseEvent) => void;
  onEditName?: (e: React.FormEvent) => void;
  onSettings?: (e: React.MouseEvent) => void;
  onMouseEnter?: (e: React.MouseEvent) => void;
  onMouseLeave?: (e: React.MouseEvent) => void;
  onInputEditChange?: (e: React.FormEvent) => void;
}

function CardAction({ icon, label, onClick }: { icon: string; label: string; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      className="pointer-events-auto flex size-6 items-center justify-center rounded-studio-sm border border-studio-line-strong bg-studio-panel text-studio-text hover:bg-studio-hover"
    >
      <Icon id={icon} size={14} />
    </button>
  );
}

export function AssetCard({
  display = "square",
  icon = "model",
  title,
  action = "add",
  disabled = false,
  selected = false,
  editError = null,
  objectFit = "cover",
  image = null,
  tip = null,
  tooltip = null,
  showTip,
  onSettings,
  onDrag = null,
  onClick,
  onRemove,
  onEditName = null,
  onInputEditChange,
  onMouseEnter,
  onMouseLeave,
  className = "",
  closeTip,
  interactiveTip,
  children = null,
}: AssetCardProps) {
  const [isHover, setIsHover] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [name, setName] = useState(title);
  const skipBlur = useRef(false);

  const isRow = display === "row";

  return (
    <div
      className={cn(
        "asset-card group/card relative min-w-0 rounded-studio border border-studio-line bg-studio-field transition-colors duration-100",
        !disabled && "hover:z-[3] hover:border-studio-line-strong hover:bg-studio-raised",
        disabled && "opacity-55",
        selected && "border-studio-accent",
        className,
      )}
      draggable={onDrag != null && !disabled}
      onDragStart={onDrag ?? undefined}
      onMouseEnter={(e) => {
        setIsHover(true);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setIsHover(false);
        onMouseLeave?.(e);
      }}
    >
      {/* the whole card is the button; the small actions sit above it */}
      <button
        type="button"
        className="absolute inset-0 z-[2] block h-full w-full rounded-studio disabled:cursor-not-allowed"
        onClick={onClick}
        disabled={disabled}
        aria-label={`${action === "edit" ? "Select" : "Add"} ${name}`}
        title={tooltip || (tip ? undefined : String(name ?? ""))}
      />

      {isRow ? (
        <div className="flex h-8 items-center gap-2 pl-2 pr-2 text-studio-muted group-hover/card:text-studio-text">
          <Icon id={icon} size={17} className={cn(action === "edit" ? "text-studio-cyan" : "")} />
          <span className="min-w-0 flex-1 truncate text-[12px] leading-[16px] text-studio-text">{name}</span>
          {action === "edit" && <span className="size-1.5 shrink-0 rounded-full bg-studio-cyan" title="In this world" />}
        </div>
      ) : (
        <div>
          <div className="aspect-square w-full overflow-hidden rounded-t-studio-sm border-b border-studio-line bg-studio-panel">
            <Picture src={image} icon={icon} iconSize={26} alt="" fit={objectFit ?? "cover"} />
          </div>

          <div className="relative h-6 px-1.5">
            {isRenaming ? (
              <input
                type="text"
                autoFocus
                aria-label="Name"
                defaultValue={name}
                className="absolute inset-0 z-[4] h-full w-full rounded-studio-sm border border-studio-accent bg-studio-field px-1.5 text-[11px] text-studio-text outline-none"
                onChange={onInputEditChange}
                onBlur={(e) => {
                  if (!skipBlur.current && e.currentTarget.value) {
                    setName(e.currentTarget.value);
                    onEditName(e);
                  }
                  skipBlur.current = false;
                  setIsRenaming(false);
                }}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Escape") skipBlur.current = true;
                  if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
                }}
              />
            ) : (
              <span
                className={cn(
                  "block truncate text-[11px] leading-6 text-studio-muted group-hover/card:text-studio-text",
                  onEditName && "relative z-[3] cursor-text",
                )}
                onDoubleClick={onEditName ? () => setIsRenaming(true) : undefined}
                title={onEditName ? "Double click to rename" : undefined}
              >
                {name}
              </span>
            )}
          </div>

          {editError && (
            <p role="alert" className="px-1.5 pb-1.5 text-[11px] leading-[14px] text-studio-error">
              {editError}
            </p>
          )}

          {(onSettings || onRemove || onEditName) && (
            <div className="pointer-events-none absolute right-1 top-1 z-[4] flex gap-1 opacity-0 focus-within:opacity-100 group-hover/card:opacity-100">
              {onEditName && <CardAction icon="pencil" label="Rename" onClick={() => setIsRenaming(true)} />}
              {onSettings && <CardAction icon="settings" label="Settings" onClick={onSettings} />}
              {onRemove && <CardAction icon="trash" label="Delete" onClick={onRemove} />}
            </div>
          )}
        </div>
      )}

      {tip && (
        <Tip position="fixed" visible={isHover || showTip} interactive={interactiveTip} closeState={closeTip}>
          {children ? (
            children
          ) : (
            <dl>
              <dt>{title}</dt>
              <dd>{tip}</dd>
            </dl>
          )}
        </Tip>
      )}
    </div>
  );
}
