import React from "react";
import { BrandLogo, PRODUCT_NAME } from "../brand";

/** Full page screen in the studio's own look: loading, sign in, errors. */
export function StudioPage({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <main aria-label={label} className="studio-page studio-map fixed inset-0 z-[90] flex flex-col items-center justify-center px-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <BrandLogo size={52} />
        <h1 className="studio-wordmark text-[20px] leading-[28px]">{PRODUCT_NAME}</h1>
      </div>
      <div className="mt-6 flex min-h-[96px] flex-col items-center gap-4 text-[13px] leading-[19px] text-studio-muted">{children}</div>
    </main>
  );
}

export function StudioLoading({ message = "Loading the world" }: { message?: string }) {
  return (
    <StudioPage label="Loading">
      <div className="studio-progress" />
      <p role="status">{message}</p>
    </StudioPage>
  );
}
