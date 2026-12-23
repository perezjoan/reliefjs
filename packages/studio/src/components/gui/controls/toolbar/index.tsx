import React from "react";
import Icon from "../../../../ui/icon";

interface ToolbarAction {
  icon: string;
  label?: string;
  disabled: boolean;
  onAction: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

interface ToolbarProps {
  actions: ToolbarAction[];
}

function _Toolbar({ actions }: ToolbarProps) {
  return (
    <div className="flex w-full flex-row items-center gap-1">
      {actions.map((action, i) => (
        <button
          key={i}
          type="button"
          className="studio-tool"
          title={action.label ?? action.icon}
          aria-label={action.label ?? action.icon}
          onClick={(e) => {
            e.preventDefault();
            action.onAction(e);
          }}
          disabled={action.disabled}
        >
          <Icon id={action.icon} size={18} />
        </button>
      ))}
    </div>
  );
}

export const Toolbar = React.memo(_Toolbar);
