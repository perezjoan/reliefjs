import React from "react";
import { classes } from "../../../../utils/classes";
import { Picture } from "../../../../ui/picture";

interface IconGroupProps {
  value: string;
  items: { id: string; image?: string; icon?: string; label?: string; name?: string }[];
  onChange: (value: string) => void;
}

export function IconGroup({ value, items, onChange }: IconGroupProps) {
  return (
    <div className="flex items-center rounded-studio border border-studio-line bg-studio-field p-0.5">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          title={item.label ?? item.name ?? item.id}
          aria-label={item.label ?? item.name ?? item.id}
          aria-pressed={item.id === value}
          className={classes(
            "h-6 flex-1 rounded-studio-sm",
            item.id === value ? "bg-studio-hover [&_.icon]:text-studio-text" : "hover:[&_.icon]:text-studio-text",
          )}
          onClick={() => onChange(item.id)}
        >
          <Picture src={item.image} icon={item.icon ?? "image"} iconSize={16} fit="contain" />
        </button>
      ))}
    </div>
  );
}
