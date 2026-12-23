import React from "react";

export function NotFound({ message = "Nothing matches. Try another word or clear the filters." }) {
  return (
    <p className="mx-auto w-full max-w-[220px] py-10 text-center text-[13px] leading-[19px] text-studio-muted">{message}</p>
  );
}
