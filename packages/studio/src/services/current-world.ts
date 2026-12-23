/** Which world this tab edits: `/studio?world=<id>`. Never stored, so tabs can't mix. */

let current: string | undefined;

/** Set once the server has said which world the address stands for. */
export function setCurrentWorld(id: string | undefined) {
  current = id;
}

export function currentWorldId(): string | undefined {
  if (current) return current;
  if (typeof window === "undefined") return undefined;
  return new URLSearchParams(window.location.search).get("world") || undefined;
}

/** A server action that takes the world first, called for the world of this tab. */
export function forWorld<A extends unknown[], R>(action: (world: string | undefined, ...args: A) => Promise<R>) {
  return (...args: A): Promise<R> => action(currentWorldId(), ...args);
}

/** The game page of this world. */
export function gameUrl(): URL {
  const url = new URL("/", window.location.origin);
  const world = currentWorldId();
  if (world) url.searchParams.set("world", world);
  return url;
}

/** The studio page of another world. */
export function studioUrl(world: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set("world", world);
  url.hash = "";
  return url.toString();
}
