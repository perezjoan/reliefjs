import React, { useState, useEffect } from "react";
import Icon from "../../ui/icon";
import { classes } from "../../utils/classes";

export function DropUpload({ accept, fileMaxWeight }) {
  const [isFaded, setIsFaded] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => {
      localStorage.setItem("studio_shown_upload_prompt", "true");
      setIsFaded(true);
    }, 3500);

    return () => {
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div
      className={classes(
        "pointer-events-none fixed left-1/2 top-1/2 flex w-[266px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 rounded-studio border border-dashed border-studio-cyan bg-studio-panel p-6 text-center text-[14px] leading-[20px] text-studio-text transition-opacity duration-500",
        isFaded && "opacity-0",
      )}
    >
      <Icon id="upload" size={26} className="text-studio-cyan" />
      <p>Drag files here from your computer</p>
      <p className="text-[12px] leading-[17px] text-studio-muted">{accept.replaceAll(",", " ")}</p>
    </div>
  );
}
