/** Holds the panel that is open beside the rail. */
export function ContentTab({ children }) {
  return <div className="pointer-events-none flex max-h-full min-h-0 [&>*]:pointer-events-auto">{children}</div>;
}
