import { ReactNode } from "react";
import Icon from "../../../ui/icon";

type AlertType =
  | "Success"
  | "Danger"
  | "Info"
  | "Warning"
  | "Question"
  | "None"
  | "Lock";

export interface AlertProps {
    type?: AlertType;
    title?: ReactNode;
    message: ReactNode;
    action?: ReactNode;
    onClose?: () => unknown;
    secondaryAction?: any;
    secondaryActionLabel?: string;
}

function getAlertIcon(type: AlertType) {
  if (type === "Success")
    return <Icon id="check" size={32} strokeWidth={1.4} className="text-studio-ok" />;

  if (type === "Info")
    return <Icon id="info" size={32} strokeWidth={1.4} className="text-studio-cyan" />;

  if (type === "Danger")
    return <Icon id="warning" size={32} strokeWidth={1.4} className="text-studio-error" />;

  if (type === "Warning")
    return <Icon id="warning" size={32} strokeWidth={1.4} className="text-studio-warn" />;

  if (type === "Lock")
    return <Icon id="lock" size={32} strokeWidth={1.4} className="text-studio-text" />;

  return null;
}

export function Alert({
    type = "Danger",
    title,
    message,
    action = "Okay",
    secondaryAction = null,
    secondaryActionLabel = null,
    onClose,
}: AlertProps) {
    //
    const icon = getAlertIcon(type);

    return (
        <div className="flex flex-col gap-4">
            {title && <h1 className="text-center text-[16px] font-semibold leading-[22px] text-studio-text">{title}</h1>}

            <div className="flex flex-col items-center gap-4">
                {icon}

                {message && <p className="text-center text-[13px] leading-[19px] text-studio-muted">{message}</p>}
            </div>

            {(action || secondaryAction) && (
                <div className="flex gap-2">
                    {action && (
                        <button
                            className="flex-1 h-8 rounded-studio border border-studio-line-strong text-[13px] text-studio-text hover:bg-studio-hover"
                            onClick={(e) => {
                                e.stopPropagation();
                                onClose();
                            }}
                        >
                            {action}
                        </button>
                    )}
                    {secondaryAction && (
                        <button
                            className="flex-1 h-8 rounded-studio border border-studio-line-strong text-[13px] text-studio-text hover:bg-studio-hover"
                            onClick={(e) => {
                                e.stopPropagation();
                                secondaryAction();
                                onClose();
                            }}
                        >
                            {secondaryActionLabel}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
