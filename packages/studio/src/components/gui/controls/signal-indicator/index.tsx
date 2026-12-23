import { memo } from "react";

import Icon from "../../../../ui/icon";

function _SignalIndicator({ config }) {
  return (
    <div className="relative flex items-center min-h-[34px] h-[34px] rounded-studio bg-studio-raised p-2.5 gap-2.5 border border-studio-ok/40 text-[11px] font-normal leading-[13px]">
      <Icon
        id="emitter"
        width={14}
        height={14}
        className="text-studio-ok"
      />
      {config.name || config.event}
    </div>
  );
}

export const SignalIndicator = memo(_SignalIndicator);
