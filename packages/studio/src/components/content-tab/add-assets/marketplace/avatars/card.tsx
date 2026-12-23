import React from "react";
import type { ComponentData } from "@reliefjs/engine";
import { useEventCallback } from "../../../../../hooks/use-event-callback";
import type { VrmInfo } from "../../../../../lib/stock-library";
import { AssetCard } from "../../../../asset-card";
import { useComponentAddHandler } from "../../../../../hooks/use-component-add-handler";

function avatarFormatter(info: VrmInfo): ComponentData {
  return {
    name: info.name,
    type: "avatar",
    url: info.url || info.glb,
    urlCompressed: info.urlCompressed || info.glbCompressed,
    image: info.image,
    // avatars are 2.7 high as loaded; this is the size of the player in the examples (1.92)
    scale: { x: 0.71, y: 0.71, z: 0.71 },
  };
}

export function Card({ avatarItem }: { avatarItem: VrmInfo }) {
  //
  const handler = useComponentAddHandler(avatarFormatter);

  const handleClick = useEventCallback(() => {
    //
    handler.handleAdd(avatarItem);
  }, []);

  const handleDrag = useEventCallback((e: React.DragEvent) => {
    //
    handler.handleDrag(e, avatarItem);
  }, []);

  return (
    <AssetCard
      key={avatarItem.id}
      display="square"
      icon="avatar"
      title={avatarItem.name}
      image={avatarItem.image}
      onClick={handleClick}
      onDrag={handleDrag}
      editable={false}
      onEditName={null}
    />
  );
}
