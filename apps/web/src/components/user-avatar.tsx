import { cn } from "cn";
import { getInitials } from "@/lib/utils";

export function UserAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full pz-tile border border-(--pz-tile-border) text-xs font-semibold text-(--pz-icon-active)",
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
