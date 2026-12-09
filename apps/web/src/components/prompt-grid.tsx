import type { ReactNode } from "react";

export function PromptGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3.5">{children}</div>;
}
