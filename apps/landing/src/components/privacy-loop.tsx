"use client";

import { useRef, useState } from "react";

const TRIP_MS = 1600;

const STOPS = [
  { name: "Your text box", detail: "ChatGPT, Claude, Gemini and other chat sites" },
  { name: "Gemini Nano", detail: "Built into Chrome, runs on your hardware" },
  { name: "Editable preview", detail: "You review, then you send" },
];

export function PrivacyLoop() {
  const [isOffline, setIsOffline] = useState(false);
  const [rewriteCount, setRewriteCount] = useState(0);
  const [isTraveling, setIsTraveling] = useState(false);
  const tripTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function runRewrite() {
    clearTimeout(tripTimer.current);
    setIsTraveling(false);
    requestAnimationFrame(() => setIsTraveling(true));
    tripTimer.current = setTimeout(() => {
      setIsTraveling(false);
      setRewriteCount((count) => count + 1);
    }, TRIP_MS);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-stretch">
      <div className="device-frame" data-traveling={isTraveling}>
        <p className="device-label">Your computer</p>
        <ol className="relative grid gap-4 sm:grid-cols-3">
          <span className="loop-track" aria-hidden="true">
            <span className="loop-packet" />
          </span>
          {STOPS.map((stop) => (
            <li key={stop.name} className="loop-stop">
              <span className="block font-semibold text-ink">{stop.name}</span>
              <span className="mt-1 block text-sm text-graphite">{stop.detail}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={runRewrite} className="chip-button">
            <span className="chip-spark" aria-hidden="true" />
            Run a rewrite
          </button>
          <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
            <button
              type="button"
              role="switch"
              aria-checked={isOffline}
              onClick={() => setIsOffline((offline) => !offline)}
              className="switch"
            >
              <span className="switch-thumb" />
            </button>
            Turn off Wi‑Fi
          </label>
        </div>
      </div>

      <div className="cloud-panel" data-offline={isOffline}>
        <svg viewBox="0 0 64 40" className="h-10 w-16" aria-hidden="true">
          <path
            d="M18 36h30a12 12 0 0 0 1-24 16 16 0 0 0-30-2A12 12 0 0 0 18 36Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path d="M8 4 56 38" stroke="var(--color-signal)" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <dl className="mt-4 grid gap-3 text-sm">
          <div>
            <dt className="text-graphite">Sent to any server</dt>
            <dd className="text-2xl font-semibold text-ink tabular-nums">0 bytes</dd>
          </div>
          <div>
            <dt className="text-graphite">Rewrites run here</dt>
            <dd className="text-2xl font-semibold text-ink tabular-nums">{rewriteCount}</dd>
          </div>
        </dl>
        <p className="mt-4 max-w-[24ch] text-sm text-graphite" aria-live="polite">
          {isOffline ? "Wi‑Fi is off. Rewrites still work." : "No account, no API key, no upload."}
        </p>
      </div>
    </div>
  );
}
