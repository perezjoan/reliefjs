import React, { useId, useState } from "react";
import type { StudioControlDescriptor } from "@reliefjs/engine-edit/component-editor/studio-control";
import { useInput } from "../../use-input";

export const FIELD =
  "h-7 w-full rounded-studio border bg-studio-field px-2 text-[12px] leading-[16px] text-studio-text outline-none hover:border-studio-line-strong focus:border-studio-accent";

interface DraftFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  shown: string;
  /** What is wrong with the text, or null. */
  check: (text: string) => string | null;
  onCommit: (text: string) => void;
}

/** A text field that keeps what is typed until Enter or leaving, and says what is wrong. */
export function DraftField({ shown, check, onCommit, ...rest }: DraftFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const error = draft == null ? null : check(draft);
  const errorId = useId();

  const commit = () => {
    if (draft != null && !error && draft !== shown) onCommit(draft);
    setDraft(null);
  };

  return (
    <>
      <input
        {...rest}
        data-noundo={true}
        className={`${FIELD} ${error ? "border-studio-error" : "border-studio-line"}`}
        value={draft ?? shown}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") commit();
          else if (e.key === "Escape") setDraft(null);
        }}
      />
      {error && (
        <span id={errorId} className="mt-1 block text-[11px] leading-[14px] text-studio-error">
          {error}
        </span>
      )}
    </>
  );
}

const parse = (text: string) => (text.trim() === "" ? NaN : Number(text.trim().replace(",", ".")));

/** A number that needs all its digits, such as a latitude. */
export function NumberField({ config }: { config: StudioControlDescriptor }) {
  const { min, max, decimals = 2, suffix = "" } = config;
  const { value, onChange } = useInput({ source: config.value, onChange: config.onChange });

  return (
    <div className="relative [&>input]:pr-6">
      <DraftField
        type="text"
        inputMode="decimal"
        aria-label={String(config.label)}
        shown={String(Number(Number(value ?? 0).toFixed(decimals)))}
        check={(text) => {
          const number = parse(text);
          if (!Number.isFinite(number)) return "Type a number.";
          return number < min || number > max ? `Between ${min} and ${max}.` : null;
        }}
        onCommit={(text) => onChange(parse(text), false)}
      />
      <span className="pointer-events-none absolute right-2 top-1.5 text-[12px] leading-[16px] text-studio-faint">{suffix}</span>
    </div>
  );
}

function zoneError(zone: string): string | null {
  if (!zone) return "Type a time zone, like Europe/Paris.";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return null;
  } catch {
    return "Not a known time zone. Use a name like Europe/Paris.";
  }
}

export function TimeZoneField({ config }: { config: StudioControlDescriptor }) {
  const { value, onChange } = useInput({ source: config.value, onChange: config.onChange });
  const listId = useId();

  return (
    <>
      <DraftField
        type="text"
        list={listId}
        spellCheck={false}
        aria-label={String(config.label)}
        shown={String(value ?? "UTC")}
        check={(text) => zoneError(text.trim())}
        onCommit={(text) => onChange(text.trim(), false)}
      />
      <datalist id={listId}>
        {(Intl as any).supportedValuesOf("timeZone").map((zone: string) => (
          <option key={zone} value={zone} />
        ))}
      </datalist>
    </>
  );
}
