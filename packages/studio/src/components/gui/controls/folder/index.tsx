import React from "react";
import { Picture } from "../../../../ui/picture";
import { classes } from "../../../../utils/classes";
import Icon from "../../../../ui/icon";

interface CollapseProps {
  collapsed: boolean;
  count: number | null;
  image: string | null;
  title: string;
  onToggle: () => void;
  style?: React.CSSProperties;
  actions?: React.ReactNode | null;
}

const Collapse = React.memo(
  ({
    collapsed,
    count,
    image,
    title,
    onToggle,
    style = {},
    actions = null,
  }: CollapseProps) => {
    return (
      <div className="folder-header -mx-3 flex w-[calc(100%+24px)] items-center border-t border-studio-line" style={style}>
        <button
          type="button"
          aria-expanded={!collapsed}
          className="flex h-8 min-w-0 flex-1 items-center gap-1.5 px-3 text-left hover:bg-studio-raised"
          onClick={() => onToggle()}
        >
          <Icon
            id="chevron-right"
            size={12}
            className={classes("shrink-0 text-studio-muted transition-transform duration-100", !collapsed && "rotate-90")}
          />
          {image && (
            <span className="size-5 shrink-0 overflow-hidden rounded-studio-sm">
              <Picture src={image} iconSize={16} fit="contain" />
            </span>
          )}
          <span className="min-w-0 truncate text-[12px] font-semibold leading-[16px] text-current">
            {title}
            {count != null && <span className="font-normal text-studio-muted">{` ${count}`}</span>}
          </span>
        </button>
        {actions && <div className="pr-2">{actions}</div>}
      </div>
    );
  }
);

export function Folder({
  title,
  collapsed,
  count = null,
  image = null,
  onToggle,
  color = null,
  children,
  style = {},
  headerStyle = {},
  headerActions = null,
}) {
  //
  return (
    <div
      className={classes(
        "folder flex w-full shrink-0 flex-col",
        color != null && "[&_.folder-header]:text-studio-cyan",
        collapsed && "collapsed"
      )}
      style={style}
    >
      <Collapse
        title={title}
        count={count}
        image={image}
        collapsed={collapsed}
        onToggle={onToggle}
        style={headerStyle}
        actions={headerActions}
      />
      <div
        className={classes("folder-content w-full pb-3 pt-1")}
        style={{
          display: collapsed ? "none" : "block",
        }}
      >
        {children}
      </div>
    </div>
  );
}
