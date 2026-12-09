import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StateAction {
  label: string;
  href: string;
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action: StateAction;
  children?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action, children }: EmptyStateProps) {
  return (
    <div className="pz-l1 flex flex-col items-center gap-3 rounded-2xl border border-border p-10 text-center">
      <span className="pz-tile grid size-[52px] place-items-center rounded-[14px] border border-(--pz-tile-border) text-(--pz-icon-active)">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-[15px] font-semibold">{title}</p>
        <p className="text-[13px] text-muted-foreground">{description}</p>
      </div>
      <Button asChild>
        <Link href={action.href}>{action.label}</Link>
      </Button>
      {children}
    </div>
  );
}
