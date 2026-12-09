import Link from "next/link";
import { PencilIcon, Trash2Icon } from "lucide-react";
import type { ReactNode } from "react";
import type { Prompt } from "@promptizer/shared";
import { CopyPromptButton } from "@/components/copy-prompt-button";
import { MarkdownPreview } from "@/components/markdown-preview";
import { PageHeader } from "@/components/page-header";
import { ALL_PROMPTS_BACK_LINK, PROMPT_PAGE_LAYOUT_CLASS } from "@/components/prompt-page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SOURCE_LABEL_BY_MODEL, formatPromptDate } from "@/lib/prompts/prompts";

function DetailRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{term}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function PromptDetails({ prompt }: { prompt: Prompt }) {
  return (
    <dl className="pz-l1 flex flex-col gap-4 rounded-xl border border-border p-4">
      <DetailRow term="Category">{prompt.category?.name ?? "None"}</DetailRow>
      {prompt.model && <DetailRow term="Source">{SOURCE_LABEL_BY_MODEL[prompt.model]}</DetailRow>}
      {prompt.tags.length > 0 && (
        <DetailRow term="Tags">
          <span className="flex flex-wrap gap-1">
            {prompt.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </span>
        </DetailRow>
      )}
      <DetailRow term="Created">
        <time dateTime={prompt.createdAt}>{formatPromptDate(prompt.createdAt)}</time>
      </DetailRow>
      <DetailRow term="Updated">
        <time dateTime={prompt.updatedAt}>{formatPromptDate(prompt.updatedAt)}</time>
      </DetailRow>
    </dl>
  );
}

export function PromptDetailView({ prompt }: { prompt: Prompt }) {
  return (
    <>
      <PageHeader title={prompt.title} back={ALL_PROMPTS_BACK_LINK} />
      <div className={PROMPT_PAGE_LAYOUT_CLASS}>
        <div className="flex min-w-0 flex-col gap-3.5">
          <MarkdownPreview source={prompt.text} className="pz-well min-w-0 rounded-xl border border-border p-3.5" />
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-muted-foreground">
              Updated{" "}
              <time dateTime={prompt.updatedAt} title={`Created ${formatPromptDate(prompt.createdAt)}`}>
                {formatPromptDate(prompt.updatedAt)}
              </time>
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <CopyPromptButton text={prompt.text} />
              </TooltipTrigger>
              <TooltipContent>Copy prompt</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="outline" size="icon">
                  <Link href={`/prompts/${prompt.id}/edit`} aria-label="Edit prompt">
                    <PencilIcon aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Edit prompt</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="outline" size="icon" className="text-destructive">
                  <Link href={`/prompts/${prompt.id}/delete`} aria-label="Delete prompt">
                    <Trash2Icon aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete prompt</TooltipContent>
            </Tooltip>
          </div>
        </div>
        <PromptDetails prompt={prompt} />
      </div>
    </>
  );
}
