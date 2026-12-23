import Icon from "../../icon";

export function Button({ close, data }) {
  const icon = data.icon && <Icon id={data.icon.name} size={14} className="pointer-events-none" />;

  return (
    <button
      type="button"
      className="js-prevent-custom-select-close mt-1 flex h-8 shrink-0 items-center justify-center gap-2 border-t border-studio-line text-[12px] leading-[16px] text-studio-text hover:bg-studio-hover"
      onClick={() => {
        data.onClick();
        close();
      }}
    >
      {data.icon?.pos === "left" && icon}
      <span className="pointer-events-none truncate">{data.label}</span>
      {data.icon?.pos === "right" && icon}
    </button>
  );
}
