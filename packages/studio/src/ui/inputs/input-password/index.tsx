import { useState } from "react";
import { InputBase, type InputBaseProps } from "../input-base";
import Icon from "../../icon";

export function InputPassword(props: InputBaseProps) {
  const [isShown, setIsShown] = useState(false);

  return (
    <InputBase {...props} type={isShown ? "text" : "password"} className="[&_.input-base]:pr-10">
      <button
        type="button"
        aria-label={isShown ? "Hide the password" : "Show the password"}
        onClick={() => setIsShown(!isShown)}
        className="absolute right-1 top-[26px] flex size-8 items-center justify-center text-studio-muted hover:text-studio-text"
      >
        <Icon id={isShown ? "eye-hidden" : "eye"} size={16} />
      </button>
    </InputBase>
  );
}
