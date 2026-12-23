import { useRef, useState } from "react";
import { GameData } from "../../types/game-data";
import { createPortal } from "react-dom";

import { Icon } from "../icon";


interface ErrorOverlayProps {
  errors: Array<{
    scope: "script" | "engine";
    message: string;
    stack: string;
    data?: any;
    script?: any;
  }>;
  game: GameData;
  onClose: () => void;
}

function _ErrorOverlay({ errors, onClose, game }: ErrorOverlayProps) {
  //
  const [isMinimized, setIsMinimized] = useState(true);
  const [stackToggled, setStackToggled] = useState(true);
  const [isCopied, setIsCopied] = useState(false);

  const [index, setIndex] = useState(0);

  const errorsRef = useRef(errors);

  if (!errors.length) {
    return null;
  }

  if (errorsRef.current !== errors) {
    errorsRef.current = errors;
    setIndex(0);
  }

  const error = errors[index];

  const message = error.message;

  const stackInfos = parseStack(error.stack);

  const includeEngine = false;

  const stack = stackInfos
    .filter(
      (it) =>
        includeEngine ||
        (!it.file.startsWith("http") && !it.file.startsWith("webpack-internal"))
    )
    .map(
      (it) =>
        `at ${it.prefix} (${it.file}:${
          it.location ? `${it.location.line}:${it.location.column}` : ""
        })`
    )
    .join("\n");

  let lastLine = stackInfos[0] ?? {
    prefix: "",
    file: "",
    location: null,
  };

  let { prefix, file, location } = lastLine || {};

  let snippet = null;

  if (file && location) {
    //

    const script =
      error.script?.uri === lastLine.file
        ? error.script
        : Object.values(game.components).find(
            (it) => it.type === "script" && it.uri === lastLine.file
          );

    if (script) {
      snippet = getSnippet(script?.emit?.code ?? "", lastLine.location);
    }
  }

  if (isMinimized) {
    return createPortal(
      <button
        type="button"
        className="studio-page fixed bottom-9 right-3 z-[9999] flex items-center gap-3 rounded-studio border border-studio-error bg-studio-panel px-3 py-2 text-[12px] leading-[16px] text-studio-text"
        onClick={() => setIsMinimized(false)}
      >
        <Icon id="warning" size={16} className="text-studio-error" />
        <span className="max-w-[300px] truncate">{message}</span>
        <span className="text-studio-accent-hover">Details</span>
      </button>,
      document.body,
    );
  }

  return createPortal(
    <div className="studio-page fixed inset-0 z-[9999] flex items-center justify-center bg-studio-bg/80 p-6">
      <div
        role="dialog"
        aria-label="Error"
        className="flex max-h-full w-full max-w-[880px] flex-col overflow-hidden rounded-studio border border-studio-line-strong bg-studio-panel text-studio-text"
      >
        <header className="studio-panel-head">
          <h2 className="mr-auto">
            Error {index + 1} of {errors.length}
          </h2>
          <button
            type="button"
            className="studio-tool studio-tool-small"
            aria-label="Previous error"
            disabled={index === 0}
            onClick={() => setIndex((index) => Math.max(0, index - 1))}
          >
            <Icon id="chevron-left" size={16} />
          </button>
          <button
            type="button"
            className="studio-tool studio-tool-small"
            aria-label="Next error"
            disabled={index >= errors.length - 1}
            onClick={() => setIndex((index) => Math.min(errors.length - 1, index + 1))}
          >
            <Icon id="chevron-right" size={16} />
          </button>
          <button
            type="button"
            className="studio-tool studio-tool-small"
            aria-label="Make small"
            title="Make small"
            onClick={() => setIsMinimized(true)}
          >
            <Icon id="chevron-bottom" size={16} />
          </button>
          <button
            type="button"
            className="studio-tool studio-tool-small"
            aria-label="Close"
            title="Close"
            onClick={() => onClose()}
          >
            <Icon id="close" size={16} />
          </button>
        </header>

        <div className="flex-1 overflow-auto p-4 text-[13px] leading-[19px]">
          <p className="mb-4 text-studio-error">{message}</p>

          {snippet && (
            <div className="mb-4 overflow-hidden rounded-studio border border-studio-line">
              <div className="flex items-center justify-between border-b border-studio-line px-3 py-1 text-[12px] text-studio-muted">
                <span>
                  {file} ({location.line}:{location.column}) @ {prefix}
                </span>
                <button
                  type="button"
                  className="studio-tool studio-tool-small"
                  onClick={() => {
                    navigator.clipboard.writeText(snippet).then(() => {
                      setIsCopied(true);
                      setTimeout(() => setIsCopied(false), 2000);
                    });
                  }}
                >
                  {isCopied ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto bg-studio-field p-3 font-mono text-[12px]">{snippet}</pre>
            </div>
          )}

          {stack && (
            <>
              <button
                type="button"
                className="text-studio-accent-hover hover:underline"
                aria-expanded={!stackToggled}
                onClick={() => setStackToggled(!stackToggled)}
              >
                {stackToggled ? "Show where it happened" : "Hide where it happened"}
              </button>
              {!stackToggled && (
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-studio bg-studio-field p-3 font-mono text-[12px]">
                  {stack}
                </pre>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export const ErrorOverlay = _ErrorOverlay;

interface Location {
  line: number;
  column: number;
}

interface StackInfo {
  location: Location | null;
  file: string;
  prefix?: string;
}

function parseStack(stack: string): StackInfo[] {
  //
  return (stack || "")
    .split("\n")
    .map((line) => {
      const info = getStackInfo(line);
      return info;
    })
    .filter(Boolean);
}

function getStackInfo(stackLine: string): StackInfo {
  // Remove leading whitespace
  stackLine = stackLine.trim();

  // Basic structure: "at [prefix] [(file:line:column)]"
  // attention: file is an url and might contain colons
  const match = stackLine.match(/at\s+(.*?)\s+\((.*?):(\d+):(\d+)\)/);

  if (!match) {
    return null;
  }

  let [_, prefix, file, line, column] = match;

  // Clean up prefix and file
  prefix = prefix ? prefix.trim() : "anonymous";

  // If file wasn't in parentheses, it might be in the prefix
  if (!file && prefix.includes(":")) {
    const parts = prefix.split(":");
    file = parts[0];
    prefix = "anonymous";
  }

  return {
    prefix: prefix,
    file: file || "unknown",
    location: {
      line: parseInt(line, 10) || 0,
      column: parseInt(column, 10) || 0,
    },
  };
}

function getSnippet(script: string, position: Location) {
  //
  const code = script.split("\n");

  const start = Math.max(2, position.line - 5);

  const end = Math.min(code.length, position.line + 5);

  return code.slice(start, end).join("\n");
}
