import { useEffect, useState } from "react";

/** A value that changes inside the engine without telling React, read a few times a second. */
export function useLiveValue<T>(read: () => T, ms = 200): T {
  const [, refresh] = useState(0);
  const value = read();

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!Object.is(read(), value)) refresh((it) => it + 1);
    }, ms);
    return () => clearInterval(id);
  });

  return value;
}
