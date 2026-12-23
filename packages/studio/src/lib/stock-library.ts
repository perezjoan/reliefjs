import { Assets } from "@reliefjs/engine/internal/resources/assets";

/** The avatars and models that come with the engine, as the library shows them. */

export interface VrmInfo {
  id: string;
  name: string;
  url: string;
  urlCompressed?: string;
  image: string;
  description?: string;
  glb?: string;
  glbCompressed?: string;
}

export interface LibraryItem {
  id: string;
  name: string;
  tags: string[];
  url: string;
  image: string;
}

function withIds<T extends object>(items: Record<string, T>): (T & { id: string })[] {
  return Object.entries(items).map(([id, item]) => ({ id, ...item }));
}

export const STOCK_AVATARS: VrmInfo[] = withIds(Assets.avatars);

export const STOCK_MODELS: LibraryItem[] = withIds(Assets.props);
