import { InputBase, type InputBaseProps } from "../input-base";

export type InputTextProps = InputBaseProps;

export function InputText({ type = "text", ...rest }: InputTextProps) {
  return <InputBase type={type} {...rest} />;
}
