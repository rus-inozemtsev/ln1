import type { ReactNode } from "react";

/** Placeholder text for loading, not-found and error states of a page. */
export function PageStatus({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground text-sm">{children}</p>;
}
