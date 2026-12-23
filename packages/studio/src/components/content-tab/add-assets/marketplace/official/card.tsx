import React from "react";
import { AssetCard } from "../../../../asset-card";
import { useComponentCard } from "../../../../../hooks/use-world-setting-card";
import { iconForType } from "../../../../../ui/icon/component-icons";

/** A component type as one line: icon and name. */
export function Card({
  type,
  disabled = false,
  className = "",
}: {
  type: string;
  disabled?: boolean;
  className?: string;
}) {
  const cardData = useComponentCard(type);

  if (!cardData) return null;

  return (
    <AssetCard
      display="row"
      icon={iconForType(type)}
      title={cardData.title}
      action={cardData.action}
      disabled={cardData.disabled || disabled}
      onClick={cardData.handleClick}
      onDrag={cardData.handleDrag}
      tooltip={cardData.tooltip}
      className={className}
      tip={cardData.tipNeeded && cardData.description}
    />
  );
}
