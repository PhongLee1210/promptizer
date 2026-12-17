"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { SAMPLE_PROMPTS, isFillerWord, rewriteOnDevice, tidyLocally } from "@/lib/rewrite";

type StagePhase = "editing" | "marking" | "collapsing" | "writing" | "done";
type RewriteSource = "device" | "sample" | "local";

const MARK_STEP_MS = 45;
const COLLAPSE_MS = 420;
const WRITE_STEP_MS = 28;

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
  const runId = useRef(0);
  const resultRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (phase === "done") {
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const tokens = draft.split(/(?<=\s)(?=\S)/);
  const fillerCount = tokens.filter(isFillerWord).length;
  const isBusy = phase === "marking" || phase === "collapsing" || phase === "writing";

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

  function startOver() {
    runId.current += 1;
    setPhase("editing");
  }

  let fillerIndex = 0;

  return (
    <div>
      <div className="stage-card" data-phase={phase}>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
          <span className="mr-1 text-sm text-graphite">Try a prompt</span>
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

        <div className="stage-body">
          {phase === "editing" ? (
            <textarea
              aria-label="Your messy prompt"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className="messy-text stage-fill resize-none bg-transparent outline-none"
            />
          ) : phase === "marking" || phase === "collapsing" ? (
            <p aria-live="polite" className="messy-text stage-fill">
              {tokens.map((token, index) => {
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
          ) : phase === "writing" ? (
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
          <p className="stage-status" aria-live="polite">
            {phase === "done"
              ? SOURCE_NOTES[source]
              : phase === "marking"
                ? `Clearing ${fillerCount} filler ${fillerCount === 1 ? "word" : "words"}…`
                : isBusy
                  ? "Rewriting into one clear paragraph…"
                  : "Edit the text, then rewrite it."}
          </p>
          {phase === "done" ? (
            <button type="button" onClick={startOver} className="chip-button chip-button-quiet stage-action">
              Start over
            </button>
          ) : (
            <button
              type="button"
              onClick={promptize}
              disabled={isBusy || draft.trim().length === 0}
              className="chip-button stage-action"
            >
              <span className="chip-spark" aria-hidden="true" />
              {isBusy ? "Rewriting" : "Rewrite prompt"}
            </button>
          )}
        </div>
      </div>
      <p className="mt-4 text-center text-sm text-graphite">
        The rewrite lands in an editable preview. Nothing is sent until you press send.
      </p>
    </div>
  );
}
