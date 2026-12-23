import Icon from "../../../ui/icon";
import ButtonPill from "../../../ui/button-pill";
import { ReactNode, useState } from "react";
import { LoadingSpinner } from "../../../ui/loading-spinner";

export type ConfirmType = "Danger" | "Success";

type ConfirmProps = {
  type?: ConfirmType;
  title?: ReactNode;
  message: ReactNode;
  action?: ReactNode;
  cancelName: string;
  onCancel?: () => unknown;
  onClose?: () => unknown;
  onAction?: () => unknown;
  setConfirmResult: any;
};


const getAlertIcon = (type: ConfirmType) => {
  if (type === "Danger")
    return <Icon id="warning" size={32} strokeWidth={1.4} className="text-studio-error" />;

  if (type === "Success")
    return <Icon id="check" size={32} strokeWidth={1.4} className="text-studio-ok" />;

  return null;
};

export function Confirm({
  type = "Danger",
  title,
  message,
  action = "Delete",
  cancelName = "Cancel",
  onCancel,
  onClose,
  onAction,
  setConfirmResult,
}: ConfirmProps) {
  //
  const [isLoading, setIsLoading] = useState(false);
  const icon = getAlertIcon(type);

  const handleAction = async (e) => {
    e.stopPropagation();
    setConfirmResult(true);

    let res = onAction?.();

    if (res instanceof Promise) {
      setIsLoading(true);
      await res;
      setIsLoading(false);
    }

    onClose?.();
  };

  const handleCancel = (e) => {
    e.stopPropagation();
    setConfirmResult(false);
    onCancel?.();
    onClose?.();
  };

  return (
    <div className="flex flex-col gap-4">
      {title && <h1 className="text-center text-[16px] font-semibold leading-[22px] text-studio-text">{title}</h1>}

      <div className="flex flex-col items-center gap-4">
        {icon}

        {message && <p className="text-center text-[13px] leading-[19px] text-studio-muted">{message}</p>}
      </div>

      {(action || onCancel) && (
        <div className="flex gap-2">
          <ButtonPill label={cancelName} color="secondary" onClick={handleCancel} className="flex-1" />

          {action && (
            <ButtonPill
              label={action}
              color={type === "Danger" ? "danger" : "primary"}
              disabled={isLoading}
              onClick={handleAction}
              className="flex-1 justify-center"
              size="m"
            >
              {isLoading && <LoadingSpinner width={14} height={14} />}
            </ButtonPill>
          )}
        </div>
      )}
    </div>
  );
}
