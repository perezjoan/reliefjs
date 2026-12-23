import React from "react";
import { LoadingSpinner } from "../../../../ui/loading-spinner";

export function Loading() {
  return (
    <div className="col-span-full w-full py-4">
      <LoadingSpinner width={22} height={22} />
    </div>
  );
}
