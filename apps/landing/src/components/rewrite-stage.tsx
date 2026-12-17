"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { SAMPLE_PROMPTS, isFillerWord, rewriteOnDevice, tidyLocally } from "@/lib/rewrite";

type StagePhase = "editing" | "marking" | "collapsing" | "writing" | "done";
type RewriteSource = "device" | "sample" | "local";

const MARK_STEP_MS = 45;
const COLLAPSE_MS = 420;
const WRITE_STEP_MS = 28;
const COPY_FLASH_MS = 1600;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, prefersReducedMotion() ? 0 : milliseconds));
}

const SOURCE_NOTES: Record<RewriteSource, string> = {
  device: "Rewritten by Gemini Nano, on this device.",
  sample: "Sample rewrite. With the extension, Gemini Nano writes this on your device.",
  local: "Quick tidy in this page. With the extension, Gemini Nano does the real rewrite on your device.",
};

export function RewriteStage() {
  const [sampleId, setSampleId] = useState(SAMPLE_PROMPTS[0]!.id);
  const [draft, setDraft] = useState(SAMPLE_PROMPTS[0]!.messy);
  const [result, setResult] = useState("");
  const [phase, setPhase] = useState<StagePhase>("editing");
  const [source, setSource] = useState<RewriteSource>("sample");
  const [copied, setCopied] = useState(false);
  const runId = useRef(0);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const resultRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (phase === "done") {
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const tokens = draft.split(/(?<=\s)(?=\S)/);
  const fillerCount = tokens.filter(isFillerWord).length;
  const isBusy = phase === "marking" || phase === "collapsing" || phase === "writing";
  const popoverOpen = phase === "writing" || phase === "done";

  function chooseSample(id: string) {
    const sample = SAMPLE_PROMPTS.find((candidate) => candidate.id === id);
    if (sample === undefined) {
      return;
    }
    runId.current += 1;
    setSampleId(id);
    setDraft(sample.messy);
    setPhase("editing");
  }

  async function promptize() {
    const currentRun = ++runId.current;
    const sample = SAMPLE_PROMPTS.find((candidate) => candidate.messy === draft);
    const onDevice = rewriteOnDevice(draft);
    setPhase("marking");
    await wait(300 + fillerCount * MARK_STEP_MS);
    if (currentRun !== runId.current) return;
    setPhase("collapsing");
    const [deviceRewrite] = await Promise.all([onDevice, wait(COLLAPSE_MS)]);
    if (currentRun !== runId.current) return;
    const nextSource: RewriteSource = deviceRewrite !== null ? "device" : sample !== undefined ? "sample" : "local";
    const nextResult = deviceRewrite ?? sample?.clean ?? tidyLocally(draft);
    setSource(nextSource);
    setResult(nextResult);
    setPhase("writing");
    await wait(nextResult.split(" ").length * WRITE_STEP_MS + 500);
    if (currentRun !== runId.current) return;
    setPhase("done");
  }

  function replace() {
    runId.current += 1;
    setDraft(result);
    setPhase("editing");
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), COPY_FLASH_MS);
    } catch {
      setCopied(false);
    }
  }

  let fillerIndex = 0;

  return (
    <div className="demo-window" data-phase={phase}>
      <div className="demo-titlebar">
        <span className="demo-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="demo-address">chatgpt.com</span>
        <span aria-hidden="true" />
      </div>

      <div className="demo-page">
        <div className="demo-thread" aria-hidden="true">
          <p className="demo-bubble demo-bubble-user">hey, quick question</p>
          <p className="demo-bubble demo-bubble-assistant">Sure — what do you need?</p>
        </div>

        <div className="demo-try-row">
          <span className="text-sm text-muted">Try a prompt</span>
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => chooseSample(sample.id)}
              aria-pressed={sampleId === sample.id && draft === sample.messy}
              className="sample-tab"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="demo-composer-wrap">
          {popoverOpen ? (
            <div className="demo-popover m-pop" role="dialog" aria-label="Promptizer rewrite preview">
              <div className="demo-popover-head">
                <img src="/logo.svg" alt="" width={16} height={16} />
                <span className="text-sm font-semibold">Promptizer</span>
              </div>
              <div className="stage-body demo-popover-body">
                {phase === "writing" ? (
                  <p aria-live="polite" className="clean-text stage-fill">
                    {result.split(" ").map((word, index) => (
                      <span key={index} className="written-word" style={{ "--order": index } as CSSProperties}>
                        {word}{" "}
                      </span>
                    ))}
                  </p>
                ) : (
                  <textarea
                    ref={resultRef}
                    aria-label="Rewritten prompt, editable"
                    value={result}
                    onChange={(event) => setResult(event.target.value)}
                    className="clean-text stage-fill resize-none bg-transparent outline-none"
                  />
                )}
              </div>
              <div className="demo-popover-actions">
                <button
                  type="button"
                  onClick={replace}
                  className="chip-button demo-action-primary"
                  disabled={phase !== "done"}
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => void copyResult()}
                  className="chip-button chip-button-quiet demo-action"
                  disabled={phase !== "done"}
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => void promptize()}
                  className="chip-button chip-button-quiet demo-action"
                  disabled={phase !== "done"}
                >
                  Retry
                </button>
              </div>
            </div>
          ) : null}

          <div className="demo-composer">
            {phase === "editing" ? (
              <textarea
                aria-label="Your messy prompt"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Type the way you think…"
                className="demo-input resize-none bg-transparent outline-none"
              />
            ) : (
              <p aria-hidden="true" className="demo-input demo-input-static">
                {tokens.map((token, index) => {
                  if (phase === "writing" || phase === "done") {
                    if (isFillerWord(token)) {
                      return null;
                    }
                    return <span key={index}>{token}</span>;
                  }
                  if (!isFillerWord(token)) {
                    return <span key={index}>{token}</span>;
                  }
                  const order = fillerIndex++;
                  return (
                    <span key={index} className="filler" style={{ "--order": order } as CSSProperties}>
                      {token}
                    </span>
                  );
                })}
              </p>
            )}
            <button
              type="button"
              onClick={() => void promptize()}
              disabled={isBusy || draft.trim().length === 0}
              className="chip-button demo-chip"
            >
              <span className="chip-spark" aria-hidden="true" />
              Promptize
            </button>
          </div>
        </div>

        <p className="stage-status demo-status" aria-live="polite">
          {phase === "done"
            ? SOURCE_NOTES[source]
            : phase === "marking"
              ? `Clearing ${fillerCount} filler ${fillerCount === 1 ? "word" : "words"}…`
              : isBusy
                ? "Rewriting into one clear paragraph…"
                : "Edit the text, then press Promptize."}
        </p>
      </div>

      <p className="mt-4 text-center text-sm text-muted">
        The rewrite lands in an editable preview. Nothing is sent until you press send.
      </p>
    </div>
  );
}
