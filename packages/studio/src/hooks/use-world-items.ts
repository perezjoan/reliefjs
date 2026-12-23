import { useMemo } from "react";
import { useCurrentGameData } from "../contexts/game-data-context";
import { useComponentTypesMap } from "./component-hooks";
import { STOCK_MODELS } from "../lib/stock-library";
import { GameData } from "../types/game-data";
import { isGlobalType, isPresetType } from "@reliefjs/world-config";

export interface ComponentInfo {
  id: string;
  name: string;
  image: string;
  group?: string;
  hint: string;
  type: string;
  data: ComponentData;
  children?: ComponentInfo[];
  _index?: number;
}

export interface AddedAssetGroup {
  id: string;
  name: string;
  image?: string;
  children: ComponentInfo[];
}

export interface GroupedWorldItems {
  globals: ComponentInfo[];
  presets: ComponentInfo[];
  portals: ComponentInfo[];
  chunkData: ComponentInfo[];
}

type ComponentData = GameData["components"][string];

/** Models without a picture show the model line icon. */
const DEFAULT_MODEL_IMAGE = "";

const LIBRARY_IMAGES = new Map(STOCK_MODELS.map((it) => [it.url, it.image]));

function getItemCategory(comp: ComponentData): keyof GroupedWorldItems {
  if (isGlobalType(comp.type)) return "globals";
  if (isPresetType(comp.type)) return "presets";
  if (comp.type === "portal") return "portals";
  return "chunkData";
}

export function useWorldItems() {
  const { store } = useCurrentGameData();

  const components = store.treeModel.getRoots();

  const cTypeMap = useComponentTypesMap();

  const result = useMemo(() => {

    function getPreviewImg(component: ComponentData) {
      let factory = cTypeMap[component.type];

      let image = factory.info.image;

      if (component.type === "image") {
        image = component.url || image;
      } else if (component.type === "avatar") {
        if (component.image) {
          image = component.image;
        }
      } else if (component.type === "model") {
        image = LIBRARY_IMAGES.get(component.url) || DEFAULT_MODEL_IMAGE;
      } else if (component.type === "geo-reference" || component.type === "data-layer" || component.type === "sun" || component.type === "street-life") {
        image = null; // the studio draws its own icon
      }

      return image;
    }

    function getName(component: ComponentData, factory) {
      return component.name || factory?.info?.title || component.type;
    }

    function formatComponent(component: ComponentData) {
      const factory = cTypeMap[component.type];

      if (factory == null) return;

      let name = getName(component, factory);

      const children = Object.values(component.children || {});

      const item: ComponentInfo = {
        id: component.id,
        type: component.type,
        name,
        image: getPreviewImg(component),
        hint: factory.info.help?.tip,
        data: component,
        children: children.map(formatComponent),
        _index: component._index,
      };

      return item;
    }

    return components.map(formatComponent).filter(Boolean);
  }, [components, cTypeMap]);

  return result;
}

export function useGroupedWorldItems(): GroupedWorldItems {
  const items = useWorldItems();

  return useMemo(() => {
    const grouped: GroupedWorldItems = {
      globals: [],
      presets: [],
      portals: [],
      chunkData: [],
    };

    for (const item of items) {
      if (!item) continue;
      const category = getItemCategory(item.data);
      grouped[category].push(item);
    }

    return grouped;
  }, [items]);
}
