"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowLeftIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isPromptListPath } from "@/lib/prompts/prompts";

export function HeaderSearch() {
  const [open, setOpen] = useState(false);

  if (isPromptListPath(usePathname())) {
    return null;
  }

  if (!open) {
    return (
      <Button type="button" variant="ghost" size="icon" aria-label="Search prompts" onClick={() => setOpen(true)}>
        <SearchIcon aria-hidden="true" className="size-4 text-muted-foreground" />
      </Button>
    );
  }

  return (
    <form
      role="search"
      action="/prompts"
      method="GET"
      className="absolute inset-x-0 bottom-0 flex h-12 items-center gap-1 pz-l1 bg-background px-3"
    >
      <Button type="button" variant="ghost" size="icon" aria-label="Close search" onClick={() => setOpen(false)}>
        <ArrowLeftIcon aria-hidden="true" />
      </Button>
      <div className="relative min-w-0 flex-1">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          name="q"
          aria-label="Search prompts"
          placeholder="Search prompts"
          autoFocus
          className="h-8 pl-8 text-[12.5px]"
        />
      </div>
    </form>
  );
}
