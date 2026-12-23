import React from "react";
import logoSrc from "./assets/logo.svg";

/**
 * The name and the logo of the product, used by the whole studio. To rename
 * it, change PRODUCT_NAME and replace assets/logo.svg (square, any size).
 */
export const PRODUCT_NAME = "Relief.js";

export function BrandLogo({ size = 22 }: { size?: number }) {
  const src = logoSrc as unknown as string | { src: string };

  return (
    <img src={typeof src === "string" ? src : src.src} width={size} height={size} alt="" className="block shrink-0" />
  );
}

export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandLogo size={size} />
      <span className="studio-wordmark">{PRODUCT_NAME}</span>
    </span>
  );
}
