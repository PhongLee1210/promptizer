import Link from "next/link";
import type { CategorySummary } from "@promptizer/shared";
import { DeletePackButton } from "@/components/delete-pack-button";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

const ALL_PACKS_BACK_LINK = { href: "/packs", label: "All packs" };

export function DeletePackView({ pack }: { pack: CategorySummary }) {
  return (
    <>
      <PageHeader title="Delete pack" back={ALL_PACKS_BACK_LINK} />
      <section
        aria-labelledby="delete-pack-question"
        className="pz-l1 flex w-full max-w-[680px] flex-col gap-4 rounded-2xl border border-border p-5"
      >
        <h2 id="delete-pack-question" className="text-[17px] font-semibold break-words">
          Delete &ldquo;{pack.name}&rdquo;?
        </h2>
        <p className="text-sm text-muted-foreground">
          This permanently deletes the pack. Prompts in it are kept — they just lose this pack and stay listed under All
          prompts.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild variant="outline">
            <Link href="/packs">Cancel</Link>
          </Button>
          <DeletePackButton packId={pack.id} />
        </div>
      </section>
    </>
  );
}
