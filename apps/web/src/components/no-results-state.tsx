import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NoResultsStateProps {
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
}

export function NoResultsState({ title, description, actionLabel, actionHref }: NoResultsStateProps) {
  return (
    <div className="pz-l1 flex flex-col items-center gap-3 rounded-2xl border border-border p-10 text-center">
      <span className="pz-tile grid size-[52px] place-items-center rounded-[14px] border border-(--pz-tile-border) text-(--pz-icon-active)">
        <SearchXIcon aria-hidden="true" className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-[15px] font-semibold">{title}</p>
        <p className="text-[13px] text-muted-foreground">{description}</p>
      </div>
      <Button asChild variant="outline">
        <Link href={actionHref}>{actionLabel}</Link>
      </Button>
    </div>
  );
}
