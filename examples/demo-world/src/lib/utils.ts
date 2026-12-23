//

import { Engine, EnterSpaceOpts, CreateSpaceResult } from "@reliefjs/engine";

export interface LoadGameOpts {
  /**
   * Base URL for fetching game data and resolving asset paths.
   * Game data is fetched from `{baseUrl}/data/static-scene.json`.
   * @example "http://localhost:3001" for development with studio
   */
  baseUrl: string;
  /** Path of the world's own folder, with its `data/`. Default: `baseUrl` itself. */
  folder?: string;
}

/**
 * @deprecated Use {@link createGame} instead, which returns the Space directly.
 *
 * Load and enter a game space from a base URL.
 * Fetches game data from `{baseUrl}/data/static-scene.json` and configures
 * the asset resolver to use the same base URL.
 */
export async function loadGame(opts: LoadGameOpts): Promise<CreateSpaceResult> {
  return createGame(opts);
}

/**
 * Once saved in the studio, a world is split up: `static-scene.json` keeps what
 * is shared and everything with a place in the world goes to `data/chunks/`.
 * `portals-index.json` names the chunks (every chunk has a portal). This puts
 * them back together; a world that was never saved in the studio has none.
 */
async function withChunks<T extends { components?: Record<string, any> }>(baseUrl: string, game: T): Promise<T> {
  const index = await fetch(`${baseUrl}/data/portals-index.json`);
  if (!index.ok) return game;
  const keys = new Set(((await index.json()) as { chunkKey: string }[]).map((p) => p.chunkKey));
  const chunks = await Promise.all(
    [...keys].map((key) => fetch(`${baseUrl}/data/chunks/${key}.json`).then((r) => (r.ok ? r.json() : null))),
  );
  return { ...game, components: Object.assign({}, game.components, ...chunks.map((c) => c?.assets)) };
}

/**
 * Create a game space from a base URL using the new explicit API.
 * Returns the Space and a reveal function for controlling intro fade timing.
 *
 * @example
 * ```ts
 * const { space, reveal } = await createGame({ baseUrl: "/games/shooter" });
 *
 * // Set up camera, controls before revealing
 * const player = space.components.byId("player");
 * initializeCamera(player);
 *
 * // Now reveal the scene
 * await reveal();
 *
 * space.use({
 *   onUpdate: (dt) => { player.position.x += dt; },
 * });
 *
 * space.start();
 * ```
 */
export async function createGame(opts: LoadGameOpts): Promise<CreateSpaceResult> {
  const { baseUrl } = opts;
  const from = baseUrl + (opts.folder ?? "");

  const res = await fetch(`${from}/data/static-scene.json`);
  if (!res.ok) throw new Error(`The world could not be read (${res.status}).`);
  const game = await withChunks(from, (await res.json()) as EnterSpaceOpts["game"]);

  const engine = Engine.getInstance();

  return engine.createSpace({
    mode: "game",
    game,
    assets: { baseUrl },
    userReady: Promise.resolve({ id: "demo", name: "Demo User" }),
  });
}
