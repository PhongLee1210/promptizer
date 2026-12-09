"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const COPY_RESET_DELAY_MS = 1400;

interface CopyPromptButtonProps extends React.ComponentProps<typeof Button> {
  text: string;
}

export function CopyPromptButton({ text, ...props }: CopyPromptButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), COPY_RESET_DELAY_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      {...props}
      data-slot="button"
      aria-label={copied ? "Copied" : "Copy prompt"}
      onClick={() => {
        navigator.clipboard.writeText(text).catch(() => {});
        setCopied(true);
      }}
    >
      {copied ? (
        <CheckIcon aria-hidden="true" className="size-4 text-(--pz-ok)" />
      ) : (
        <CopyIcon aria-hidden="true" className="size-4" />
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : "Copy prompt"}
      </span>
    </Button>
  );
}
