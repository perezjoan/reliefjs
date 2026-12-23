import { noop } from "../../../utils/js";
import Icon from "../../../ui/icon";
import { ReactNode, useState } from "react";
import { InputText } from "../../../ui/inputs/input-text";
import { InputPassword } from "../../../ui/inputs/input-password";


export interface PromptProps {
  type: "text" | "password";
  title?: ReactNode;
  message: ReactNode;
  icon?: ReactNode;
  onSubmit?: (value: string) => void | Promise<void>;
  onClose?: (value: string) => void;
}

export function Prompt({
  type = "text",
  title,
  icon = null,
  onSubmit = noop,
  onClose = noop,
}: PromptProps) {
  //

  const [value, setValue] = useState("");

  const [isChecking, setIsChecking] = useState(false);

  const [error, setError] = useState(null);

  const hasError = error != null && !isChecking;

  const handleSubmit = async () => {
    //
    try {
      setIsChecking(true);

      await onSubmit(value);

      setError(null);

      setIsChecking(false);

      onClose(value);
      //
    } catch (err) {
      //
      console.error(err);

      setError(err.message);
    } finally {
      //
      setIsChecking(false);
    }
  };

  if (icon == null) {
    //
    icon =
      type === "password" ? (
        <Icon id="warning" width={24} height={24} />
      ) : null;
  }

  return (
    <div className="flex flex-col gap-4">
      {title && <h1 className="text-studio-text text-[16px] font-semibold leading-[22px]">{title}</h1>}

      <div className="flex flex-col items-center gap-4 w-full">
        {type === "password" && (
          <InputPassword
            label="Password"
            defaultValue={value}
            placeholder="•••••••••••••••"
            hasError={hasError ? error || true : false}
            onChange={(value) => {
              setValue(value);
              setError(null);
            }}
            onKeyDown={(ev) => {
              //
              if (ev.key === "Enter") {
                ev.stopPropagation();
                handleSubmit();
              }
            }}
            disabled={isChecking}
          />
        )}
        {type === "text" && (
          <InputText
            type="email"
            label="Email"
            defaultValue={value}
            placeholder=""
            hasError={hasError ? error || true : false}
            onChange={(ev) => {
              setValue(ev);
              setError(null);
            }}
            onKeyDown={(ev) => {
              //
              if (ev.key === "Enter") {
                ev.stopPropagation();
                handleSubmit();
              }
            }}
          />
        )}

      </div>

      <button className="h-8 w-full rounded-studio bg-studio-accent text-[13px] font-medium text-studio-on-accent hover:bg-studio-accent-hover" onClick={handleSubmit}>
        Submit
      </button>
    </div>
  );
}
