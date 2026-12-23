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

export async function loadWorlds(): Promise<World[]> {
  const res = await fetch("/worlds.json");
  if (!res.ok) throw new Error(`worlds.json could not be read (${res.status}).`);
  return res.json();
}

/** The path in front of the world's own files: "" or "/worlds/district". */
export const worldPath = (world: World) => (world.folder ? `/${world.folder}` : "");
