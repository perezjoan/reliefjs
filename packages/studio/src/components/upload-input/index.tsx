import React, { useState, useRef } from "react";
import { classes } from "../../utils/classes";
import { Picture } from "../../ui/picture";
import { iconForMime } from "../../ui/icon/component-icons";
import { getMimeType } from "../../utils/mime-utils";
import Icon from "../../ui/icon";
import { showError } from "../../modals/context";
import { LoadingSpinner } from "../../ui/loading-spinner";
import { getUploadErrorMsg } from "../../services/uploader/utils";

export interface UploadInputProps {
  className?: string;
  accept?: string;
  acceptLabel?: React.ReactNode;
  note?: string;
  prompt?: string;
  withBorder: boolean;
  hasFile: string | null;
  display?: string;
  preview?: string;
  title?: string;
  fileMaxWeight?: number;
  onDelete?: () => void | Promise<void>;
  onUpload?: (file: File) => Promise<void>;
}

export function UploadInput({
  className = "",
  accept,
  acceptLabel,
  prompt: promptText,
  withBorder = false,
  preview,
  hasFile,
  title = null,
  display = "m", // s || m
  onDelete,
  onUpload,
}: UploadInputProps) {
  const [draggedOver, setDraggedOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Uploading...");

  const inputFile = useRef(null);

  const handleFiles = async (file) => {
    setLoadingLabel("Uploading...");
    setIsUploading(true);

    //
    try {
      await onUpload(file);
    } catch (error) {
      console.log("error", error);

      const { title, message } = getUploadErrorMsg(error);

      showError(message, title);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    const res = onDelete();

    if (res instanceof Promise) {
      //
      setLoadingLabel("Deleting...");
      setIsUploading(true);

      await res;

      setIsUploading(false);
    }
  };

  const isSmall = display === "s";
  const fileName = hasFile?.startsWith("http") ? hasFile.split("/").pop() : hasFile;

  return (
    <div
      className={classes(
        "upload-input relative w-full overflow-hidden rounded-studio border border-studio-line-strong bg-studio-field text-[12px] leading-[16px] text-studio-muted",
        isSmall ? "h-7" : "col-span-full h-[84px]",
        !hasFile && "border-dashed hover:border-studio-cyan hover:text-studio-text",
        !withBorder && "border-transparent",
        draggedOver && "border-studio-cyan bg-studio-raised",
        className,
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setDraggedOver(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDraggedOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDraggedOver(false);
        const file = e.dataTransfer.files[0];
        if (file) void handleFiles(file);
      }}
    >
      {isUploading ? (
        <div role="status" className="flex h-full items-center justify-center gap-2">
          <LoadingSpinner width={16} height={16} className="!w-auto" />
          {loadingLabel}
        </div>
      ) : hasFile ? (
        <>
          {isSmall ? (
            <span className="block truncate py-1.5 pl-2 pr-8 text-studio-text">{fileName}</span>
          ) : (
            <Picture src={preview} icon={iconForMime(getMimeType(preview ?? hasFile))} alt={fileName ?? ""} />
          )}
          {onDelete && (
            <button
              type="button"
              title="Remove"
              aria-label="Remove the file"
              className={classes(
                "studio-tool studio-tool-small absolute right-0.5",
                isSmall ? "top-0" : "bottom-0.5 !border-studio-line-strong !bg-studio-panel",
              )}
              onClick={handleDelete}
            >
              <Icon id="trash" size={14} />
            </button>
          )}
        </>
      ) : (
        <label
          className={classes(
            "flex h-full w-full cursor-pointer items-center justify-center gap-2 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-studio-cyan",
            isSmall ? "px-2" : "flex-col px-3 text-center",
          )}
        >
          <Icon id="upload" size={isSmall ? 14 : 18} />
          <span className="max-w-full truncate">{title || promptText || (isSmall ? "Upload" : "Drop a file or click to upload")}</span>
          {!isSmall && <span className="text-[11px] text-studio-faint">{acceptLabel || "Picture, video, sound, .glb .vrm .geojson .csv"}</span>}
          <input
            ref={inputFile}
            type="file"
            aria-label={promptText || "Upload a file"}
            className="absolute left-0 top-0 h-full w-full opacity-0 [&::file-selector-button]:hidden"
            style={{ pointerEvents: "none" }}
            onChange={() => {
              const file = inputFile.current.files[0];
              if (file) void handleFiles(file);
            }}
            accept={accept}
          />
        </label>
      )}
    </div>
  );
}
