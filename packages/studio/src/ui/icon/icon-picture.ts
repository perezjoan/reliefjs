import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { ICONS, type IconId } from "./icon-paths";

/** The icons are plain svg elements, so a very small serializer is enough. */
function toMarkup(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (!isValidElement(child)) return "";

      const { children, ...attrs } = child.props as Record<string, any>;

      if (child.type === Fragment) return toMarkup(children);

      const text = Object.entries(attrs)
        .map(([key, value]) => ` ${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${value}"`)
        .join("");

      return `<${child.type}${text}/>`;
    })
    .join("");
}

const cache = new Map<string, string>();

/** A line icon as a picture address, for places that only take a url. */
export function iconPicture(id: IconId): string {
  let uri = cache.get(id);

  if (!uri) {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 48 48" width="256" height="256" fill="none" ` +
      `stroke="#a9b8d6" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">` +
      `<rect x="-12" y="-12" width="48" height="48" fill="#13234a" stroke="none"/>${toMarkup(ICONS[id])}</svg>`;

    uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    cache.set(id, uri);
  }

  return uri;
}

/** The address of a picture, or null when there is none: the caller shows a line icon instead. */
export function ownPicture(url?: unknown): string | null {
  return typeof url === "string" && url !== "" ? url : null;
}
