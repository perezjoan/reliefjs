import list from "../../public/worlds.json";

/** The demo worlds, listed in `public/worlds.json`. */
export interface World {
  id: string;
  title: string;
  description: string;
  image: string;
  /** Folder in public/ with the world's `data/`; "" is public/ itself. */
  folder: string;
  /** Where its data comes from. */
  credit?: string;
}

/** Where the site is served, when not at the root: "/reliefjs". */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const WORLDS: World[] = list.map((w) => ({ ...w, image: BASE_PATH + w.image }));

/** The path in front of the world's own files: "" or "/worlds/district". */
export const worldPath = (world: World) => (world.folder ? `/${world.folder}` : "");
