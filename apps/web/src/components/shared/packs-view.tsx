import Link from "next/link";
import { FolderIcon, PencilIcon, Trash2Icon } from "lucide-react";
import type { PackSummary } from "@promptizer/shared";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

const NEW_PACK_ACTION = { label: "New pack", href: "/packs/new" };

const PACK_CARD_CLASS =
  "pz-l1 flex items-center gap-3.5 rounded-xl border border-border p-4 transition-[translate,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function PacksView({ packs }: { packs: PackSummary[] }) {
  return (
    <>
      <PageHeader
        title="Packs"
        count={packs.length}
        actions={
          <Button asChild>
            <Link href={NEW_PACK_ACTION.href}>{NEW_PACK_ACTION.label}</Link>
          </Button>
        }
      />
      {packs.length === 0 ? (
        <EmptyState
          icon={FolderIcon}
          title="No packs yet"
          description="Packs group related prompts together. Create one to start organizing your prompts."
          action={NEW_PACK_ACTION}
        />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3.5">
          {packs.map((pack) => (
            <li key={pack.id} className={PACK_CARD_CLASS}>
              <Link
                href={`/packs/${pack.id}`}
                className="flex min-w-0 flex-1 items-center gap-3.5 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="pz-tile grid size-[52px] shrink-0 place-items-center rounded-[14px] border border-(--pz-tile-border) text-(--pz-icon-active)">
                  <FolderIcon aria-hidden="true" className="size-6" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold" title={pack.name}>
                    {pack.name}
                  </span>
                  <span className="text-[12.5px] text-muted-foreground">
                    {pack.promptCount} {pack.promptCount === 1 ? "prompt" : "prompts"}
                  </span>
                </span>
              </Link>
              <span className="flex gap-1.5">
                <Button asChild variant="outline" size="icon">
                  <Link href={`/packs/${pack.id}/edit`} aria-label={`Rename ${pack.name}`}>
                    <PencilIcon aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="icon" className="text-destructive">
                  <Link href={`/packs/${pack.id}/delete`} aria-label={`Delete ${pack.name}`}>
                    <Trash2Icon aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
