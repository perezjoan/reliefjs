"use client";

import React from "react";
import { Icon } from "../../ui/icon";

export const inputCls =
  "w-full rounded-studio bg-studio-field border border-studio-line px-2.5 py-1.5 text-[13px] leading-[19px] text-studio-text outline-none hover:border-studio-line-strong focus:border-studio-accent disabled:opacity-50";
export const labelCls = "studio-label mb-1 block";

/** A member: profile picture and username when they made a profile, else their id. */
export function MemberName({
  subject,
  profile,
}: {
  subject: string;
  profile?: { username: string | null; avatarUrl: string | null };
}) {
  const name = profile?.username;
  const short = subject.length <= 22 ? subject : `${subject.slice(0, 12)}…${subject.slice(-6)}`;
  return (
    <span className="flex min-w-0 items-center gap-2" title={subject}>
      {profile?.avatarUrl ? (
        <img src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-5 w-5 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-studio-raised text-[11px] text-studio-muted">
          {(name ?? subject.replace(/^did:privy:|^cosmos1|^0x/, "")).charAt(0).toUpperCase()}
        </span>
      )}
      {name ? (
        <span className="truncate text-sm text-studio-text">{name}</span>
      ) : (
        <span className="truncate font-mono text-xs text-studio-text">{short}</span>
      )}
    </span>
  );
}

export function ErrorNote({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-studio border border-studio-error/30 bg-studio-error/10 px-3 py-2 text-xs text-studio-error">
      <span>{children}</span>
      {onClose && (
        <button type="button" aria-label="Close" onClick={onClose} className="text-studio-error">
          <Icon id="close" size={14} />
        </button>
      )}
    </div>
  );
}
