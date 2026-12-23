import { cn } from "../../utils/cn";

const colorClasses = {
  primary: "border-studio-accent bg-studio-accent text-studio-on-accent hover:bg-studio-accent-hover",
  secondary: "border-studio-line-strong bg-transparent text-studio-text hover:bg-studio-hover",
  danger: "border-studio-error bg-studio-error text-studio-on-accent hover:opacity-90",
};

const sizeClasses = {
  s: "h-7 px-3 text-[12px]",
  m: "h-8 px-3.5 text-[13px]",
  l: "h-9 px-4 text-[13px]",
};

interface ButtonPillProps {
  id?: string;
  label: React.ReactNode;
  color?: keyof typeof colorClasses;
  size?: keyof typeof sizeClasses;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children?: React.ReactNode;
  className?: string;
}

/** The studio's text button, with an optional icon or spinner behind the label. */
export default function ButtonPill({
  id,
  disabled = false,
  color = "primary",
  size = "m",
  label,
  onClick,
  children = null,
  className = "",
}: ButtonPillProps) {
  return (
    <button
      id={id}
      type="button"
      className={cn(
        "button-pill inline-flex items-center justify-center gap-2 rounded-studio border font-medium leading-[16px] transition-colors duration-100 disabled:opacity-50",
        colorClasses[color],
        sizeClasses[size],
        className,
      )}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
      {children}
    </button>
  );
}
