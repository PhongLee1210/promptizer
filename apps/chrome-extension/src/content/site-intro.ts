import { browser } from "wxt/browser";
import designTokens from "@promptizer/ui/tokens.css?inline";
import { icon } from "../utils/icons";
import type { IconName } from "../utils/icons";
import {
  CLAIM_SITE_INTRO_MESSAGE_TYPE,
  REPORT_SITE_INTRO_MESSAGE_TYPE,
  type ClaimSiteIntroMessage,
  type ReportSiteIntroMessage,
  type SiteIntroOutcome,
} from "../site-intro/site-intro-ledger.ts";
import { urlMatchesAnyPattern } from "./url-pattern";

export const SAMPLE_MESSY_PROMPT =
  "hey can u help me write like an email to my team about the deadline moving, its next friday now not monday, " +
  "make it not too formal but kinda professional?? and mention slides need to be done by wed i think, also thank them";

export interface SiteIntroProvider {
  readonly name: string;
  readonly logo?: IconName;
}

interface SiteIntroEntry {
  readonly provider: SiteIntroProvider;
  readonly matches: readonly string[];
}

export interface SiteIntroOptions {
  readonly isEnabled: () => boolean;
  readonly hasComposer: () => boolean;
  readonly onTry: () => void;
}

const SETTLE_VISIBLE_MS = 10_000;
const TYPING_PAUSE_MS = 3_000;
const SETTLE_TICK_MS = 500;

const CARD_TOP = 72;
const CARD_RIGHT = 16;
const CARD_WIDTH = 352;
const CARD_MAX_HEIGHT = 116;
const ART_SIZE = 96;
const POINTER_MARGIN = 24;
const CARD_Z_INDEX = 2147483646;
const CARD_EXIT_MS = 150;

const SITE_INTRO_ENTRIES: readonly SiteIntroEntry[] = [
  { provider: { name: "ChatGPT", logo: "logo-chatgpt" }, matches: ["chatgpt.com", "chat.openai.com"] },
  { provider: { name: "Claude", logo: "logo-claude" }, matches: ["claude.ai"] },
  { provider: { name: "Gemini", logo: "logo-gemini" }, matches: ["gemini.google.com"] },
  { provider: { name: "AI Studio", logo: "logo-gemini" }, matches: ["aistudio.google.com"] },
  { provider: { name: "Grok", logo: "logo-grok" }, matches: ["grok.com", "x.com/i/grok*"] },
  { provider: { name: "Perplexity", logo: "logo-perplexity" }, matches: ["perplexity.ai", "www.perplexity.ai"] },
  { provider: { name: "DeepSeek", logo: "logo-deepseek" }, matches: ["chat.deepseek.com"] },
  { provider: { name: "Copilot", logo: "logo-copilot" }, matches: ["copilot.microsoft.com"] },
  { provider: { name: "Kimi", logo: "logo-kimi" }, matches: ["kimi.com", "www.kimi.com", "kimi.moonshot.cn"] },
  { provider: { name: "Le Chat" }, matches: ["chat.mistral.ai"] },
  { provider: { name: "Meta AI" }, matches: ["meta.ai", "www.meta.ai"] },
  { provider: { name: "Qwen" }, matches: ["chat.qwen.ai"] },
  { provider: { name: "Poe" }, matches: ["poe.com"] },
  { provider: { name: "HuggingChat" }, matches: ["huggingface.co/chat*"] },
];

export function matchSiteIntroProvider(url: string): SiteIntroProvider | null {
  return SITE_INTRO_ENTRIES.find((entry) => urlMatchesAnyPattern(url, entry.matches))?.provider ?? null;
}

function isNearCard(x: number, y: number): boolean {
  return (
    x >= window.innerWidth - CARD_RIGHT - CARD_WIDTH - POINTER_MARGIN &&
    y >= CARD_TOP - POINTER_MARGIN &&
    y <= CARD_TOP + CARD_MAX_HEIGHT + POINTER_MARGIN
  );
}

function watchUntilSettled(isReady: () => boolean, onSettled: () => void): () => void {
  let visibleMs = 0;
  let interacted = false;
  let lastKeyAt = Number.NEGATIVE_INFINITY;
  let pointer: { x: number; y: number } | null = null;

  const markInteracted = () => {
    interacted = true;
  };
  const markKeyPressed = () => {
    lastKeyAt = Date.now();
  };
  const trackPointer = (event: MouseEvent) => {
    pointer = { x: event.clientX, y: event.clientY };
  };
  const trackPointerDown = (event: PointerEvent) => {
    markInteracted();
    trackPointer(event);
  };

  const listenerOptions = { capture: true, passive: true } as const;
  window.addEventListener("scroll", markInteracted, listenerOptions);
  window.addEventListener("pointerdown", trackPointerDown, listenerOptions);
  window.addEventListener("keydown", markKeyPressed, listenerOptions);
  window.addEventListener("pointermove", trackPointer, listenerOptions);
  window.addEventListener("wheel", trackPointer, listenerOptions);

  function stop(): void {
    window.clearInterval(timer);
    window.removeEventListener("scroll", markInteracted, listenerOptions);
    window.removeEventListener("pointerdown", trackPointerDown, listenerOptions);
    window.removeEventListener("keydown", markKeyPressed, listenerOptions);
    window.removeEventListener("pointermove", trackPointer, listenerOptions);
    window.removeEventListener("wheel", trackPointer, listenerOptions);
  }

  const timer = window.setInterval(() => {
    if (document.visibilityState !== "visible") {
      return;
    }
    visibleMs += SETTLE_TICK_MS;
    const settled =
      visibleMs >= SETTLE_VISIBLE_MS &&
      interacted &&
      Date.now() - lastKeyAt >= TYPING_PAUSE_MS &&
      document.fullscreenElement === null &&
      window.getSelection()?.isCollapsed !== false &&
      !(pointer !== null && isNearCard(pointer.x, pointer.y)) &&
      isReady();
    if (settled) {
      stop();
      onSettled();
    }
  }, SETTLE_TICK_MS);

  return stop;
}

async function claimShowing(): Promise<boolean> {
  const message: ClaimSiteIntroMessage = { type: CLAIM_SITE_INTRO_MESSAGE_TYPE };
  try {
    return (await browser.runtime.sendMessage(message)) === true;
  } catch {
    return false;
  }
}

function reportOutcome(outcome: SiteIntroOutcome): void {
  const message: ReportSiteIntroMessage = { type: REPORT_SITE_INTRO_MESSAGE_TYPE, outcome };
  void browser.runtime.sendMessage(message).catch(() => undefined);
}

const SITE_INTRO_STYLE = `
  :host {
    all: initial;
  }
  .pz-intro,
  .pz-intro *,
  .pz-intro *::before,
  .pz-intro *::after {
    box-sizing: border-box;
  }
  .pz-intro {
    --pz-intro-ease: cubic-bezier(0.23, 1, 0.32, 1);
    --pz-intro-cta-fill: #2f6bea;
    --pz-intro-cta-content: #ffffff;
    --pz-intro-cta-surface: linear-gradient(
      180deg,
      color-mix(in srgb, var(--pz-intro-cta-fill), white 14%) 0%,
      var(--pz-intro-cta-fill) 55%,
      color-mix(in srgb, var(--pz-intro-cta-fill), black 12%) 100%
    );
    --pz-intro-cta-elevation:
      inset 0 1px 0 rgb(255 255 255 / 0.28), inset 0 -1px 0 rgb(0 0 0 / 0.3), 0 1px 2px rgb(0 0 0 / 0.35),
      0 6px 14px -6px rgb(47 107 234 / 0.7);
    --pz-intro-cta-pressed: inset 0 2px 4px rgb(0 0 0 / 0.35), 0 1px 1px rgb(0 0 0 / 0.3);
    position: relative;
    width: ${CARD_WIDTH}px;
    display: flex;
    gap: 12px;
    padding: 8px 10px 8px 8px;
    border-radius: 12px;
    border: 1px solid var(--pz-color-border-base-floating);
    background: var(--pz-color-background-base-floating);
    box-shadow: var(--pz-elevation-base-medium);
    color: var(--pz-color-text-base-default);
    font-family: var(--pz-font-family-sans-default);
    -webkit-font-smoothing: antialiased;
    transform-origin: top right;
    opacity: 1;
    transform: none;
    transition:
      opacity 200ms var(--pz-intro-ease),
      transform 240ms var(--pz-intro-ease);
  }
  @starting-style {
    .pz-intro {
      opacity: 0;
      transform: translateY(-6px) scale(0.97);
    }
  }
  .pz-intro[data-exit="true"] {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
    pointer-events: none;
    transition-duration: ${CARD_EXIT_MS}ms;
  }
  .pz-intro__art {
    position: relative;
    flex: none;
    align-self: stretch;
    width: ${ART_SIZE}px;
    min-height: ${ART_SIZE}px;
    border-radius: 8px;
    overflow: hidden;
    background:
      radial-gradient(110% 80% at 100% 100%, var(--pz-alpha-brand-16), transparent 70%),
      var(--pz-color-background-base-inset);
  }
  .pz-intro__bubble {
    position: absolute;
    left: 11px;
    right: 11px;
    height: 28px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    padding: 0 8px;
    border-radius: 6px;
    transition:
      opacity 260ms var(--pz-intro-ease),
      transform 260ms var(--pz-intro-ease);
  }
  .pz-intro__bubble--before {
    top: 12px;
    background: var(--pz-color-background-base-raised);
    opacity: 0.55;
    transition-delay: 220ms;
  }
  .pz-intro__bubble--after {
    bottom: 12px;
    background: var(--pz-color-background-brand-subdued);
    box-shadow: inset 0 0 0 1px var(--pz-color-border-brand-default);
    transition-delay: 160ms;
  }
  @starting-style {
    .pz-intro__bubble--before {
      opacity: 1;
    }
    .pz-intro__bubble--after {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  .pz-intro__line {
    display: block;
    height: 3px;
    border-radius: 2px;
    background: var(--pz-color-fill-skeleton-default);
  }
  .pz-intro__bubble--before .pz-intro__line:nth-child(1) {
    width: 88%;
    transform: rotate(-3deg);
  }
  .pz-intro__bubble--before .pz-intro__line:nth-child(2) {
    width: 54%;
    margin-left: 22%;
    transform: rotate(4deg);
  }
  .pz-intro__bubble--after .pz-intro__line {
    background: var(--pz-color-fill-brand-default);
  }
  .pz-intro__bubble--after .pz-intro__line:nth-child(1) {
    width: 100%;
  }
  .pz-intro__bubble--after .pz-intro__line:nth-child(2) {
    width: 62%;
  }
  .pz-intro__spark {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 18px;
    height: 18px;
    margin: -9px 0 0 -9px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--pz-intro-cta-fill);
    color: var(--pz-intro-cta-content);
    box-shadow: 0 0 0 3px var(--pz-color-background-base-inset);
    transition:
      opacity 200ms var(--pz-intro-ease) 100ms,
      transform 240ms var(--pz-intro-ease) 100ms;
  }
  @starting-style {
    .pz-intro__spark {
      opacity: 0;
      transform: scale(0.6);
    }
  }
  .pz-intro__spark svg {
    width: 10px;
    height: 10px;
  }
  .pz-intro__provider {
    position: absolute;
    top: 5px;
    right: 5px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--pz-color-background-base-floating);
    color: var(--pz-color-text-base-default);
    box-shadow: 0 0 0 2px var(--pz-color-background-base-inset);
  }
  .pz-intro__provider svg {
    width: 10px;
    height: 10px;
  }
  .pz-intro__body {
    display: flex;
    flex: 1;
    min-width: 0;
    flex-direction: column;
    padding: 2px 0 0;
  }
  .pz-intro__body > * {
    transition:
      opacity 200ms var(--pz-intro-ease),
      transform 240ms var(--pz-intro-ease);
  }
  .pz-intro__body > :nth-child(2) {
    transition-delay: 40ms;
  }
  .pz-intro__body > :nth-child(3) {
    transition-delay: 80ms;
  }
  .pz-intro__body > :nth-child(4) {
    transition-delay: 120ms;
  }
  @starting-style {
    .pz-intro__body > * {
      opacity: 0;
      transform: translateY(3px);
    }
  }
  .pz-intro__eyebrow {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    line-height: 1;
    color: var(--pz-color-text-base-subdued);
  }
  .pz-intro__eyebrow img {
    width: 13px;
    height: 13px;
    border-radius: 50%;
  }
  .pz-intro__title {
    margin: 5px 0 0;
    padding-right: 22px;
    font-size: 13px;
    line-height: 17px;
    font-weight: var(--pz-font-weight-semibold);
    letter-spacing: -0.01em;
  }
  .pz-intro__description {
    margin: 1px 0 0;
    font-size: 12px;
    line-height: 16px;
    color: var(--pz-color-text-base-subdued);
  }
  .pz-intro__actions {
    display: flex;
    align-items: center;
    gap: 2px;
    margin-top: auto;
    padding-top: 6px;
  }
  button.pz-intro__button {
    all: unset;
    box-sizing: border-box;
    flex: none;
    height: 24px;
    padding: 0 8px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    white-space: nowrap;
    font-size: 12px;
    line-height: 1;
    font-weight: var(--pz-font-weight-medium);
    color: var(--pz-color-text-base-subdued);
    cursor: pointer;
    transition:
      background-color 120ms var(--pz-intro-ease),
      color 120ms var(--pz-intro-ease),
      transform 120ms var(--pz-intro-ease);
  }
  button.pz-intro__button svg {
    flex: none;
    width: 13px;
    height: 13px;
  }
  button.pz-intro__button--primary {
    padding: 0 9px 0 6px;
    background: var(--pz-intro-cta-surface);
    color: var(--pz-intro-cta-content);
    font-weight: var(--pz-font-weight-semibold);
    text-shadow: 0 1px 0 rgb(0 0 0 / 0.22);
    box-shadow: var(--pz-intro-cta-elevation);
    transition:
      box-shadow 120ms var(--pz-intro-ease),
      filter 120ms var(--pz-intro-ease),
      transform 120ms var(--pz-intro-ease);
  }
  button.pz-intro__button.pz-intro__button--primary:active {
    transform: translateY(1px);
    box-shadow: var(--pz-intro-cta-pressed);
  }
  button.pz-intro__close {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 20px;
    height: 20px;
    padding: 0;
    border-radius: 5px;
  }
  button.pz-intro__close svg {
    width: 12px;
    height: 12px;
  }
  button.pz-intro__button:active {
    transform: scale(0.97);
  }
  button.pz-intro__button:focus-visible {
    outline: 2px solid var(--pz-color-border-focus-default);
    outline-offset: 1px;
  }
  @media (hover: hover) and (pointer: fine) {
    button.pz-intro__button:hover {
      background: var(--pz-color-fill-hover-default);
      color: var(--pz-color-text-base-default);
    }
    button.pz-intro__button--primary:hover {
      background: var(--pz-intro-cta-surface);
      color: var(--pz-intro-cta-content);
      filter: brightness(1.08);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .pz-intro,
    .pz-intro[data-exit="true"],
    .pz-intro__bubble,
    .pz-intro__spark,
    .pz-intro__body > *,
    button.pz-intro__button:active,
    button.pz-intro__button.pz-intro__button--primary:active {
      transform: none;
    }
    @starting-style {
      .pz-intro,
      .pz-intro__bubble--after,
      .pz-intro__spark,
      .pz-intro__body > * {
        transform: none;
      }
    }
  }
  @media print {
    .pz-intro {
      display: none;
    }
  }
`;

function introButton(label: string, className: string, onActivate: () => void, iconName?: IconName): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.className = `pz-intro__button ${className}`.trim();
  element.innerHTML = iconName === undefined ? "" : icon(iconName, 14);
  element.append(label);
  element.addEventListener("mousedown", (event) => event.preventDefault());
  element.addEventListener("click", (event) => {
    event.stopPropagation();
    onActivate();
  });
  return element;
}

function iconOnlyButton(iconName: IconName, label: string, onActivate: () => void): HTMLButtonElement {
  const element = introButton("", "pz-intro__close", onActivate, iconName);
  element.setAttribute("aria-label", label);
  element.title = label;
  return element;
}

function line(): HTMLSpanElement {
  const element = document.createElement("span");
  element.className = "pz-intro__line";
  return element;
}

function beforeAfterArt(provider: SiteIntroProvider): HTMLDivElement {
  const art = document.createElement("div");
  art.className = "pz-intro__art";
  art.setAttribute("aria-hidden", "true");
  const before = document.createElement("div");
  before.className = "pz-intro__bubble pz-intro__bubble--before";
  before.append(line(), line());
  const spark = document.createElement("span");
  spark.className = "pz-intro__spark";
  spark.innerHTML = icon("sparkle", 10);
  const after = document.createElement("div");
  after.className = "pz-intro__bubble pz-intro__bubble--after";
  after.append(line(), line());
  art.append(before, spark, after);
  if (provider.logo !== undefined) {
    const providerBadge = document.createElement("span");
    providerBadge.className = "pz-intro__provider";
    providerBadge.innerHTML = icon(provider.logo, 10);
    art.append(providerBadge);
  }
  return art;
}

class SiteIntroCard {
  private readonly host: HTMLDivElement;
  private readonly card: HTMLElement;
  private finished = false;

  constructor(
    provider: SiteIntroProvider,
    private readonly onFinish: (outcome: SiteIntroOutcome) => void,
  ) {
    this.host = document.createElement("div");
    this.host.setAttribute("data-promptizer-site-intro", "");
    Object.assign(this.host.style, {
      position: "fixed",
      top: `${CARD_TOP}px`,
      right: `${CARD_RIGHT}px`,
      zIndex: String(CARD_Z_INDEX),
    });
    const shadow = this.host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = designTokens + SITE_INTRO_STYLE;

    this.card = document.createElement("aside");
    this.card.className = "pz-intro";
    this.card.setAttribute("aria-labelledby", "pz-intro-title");
    this.card.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        this.finish("closed");
      }
    });

    const body = document.createElement("div");
    body.className = "pz-intro__body";

    const eyebrow = document.createElement("div");
    eyebrow.className = "pz-intro__eyebrow";
    const mark = document.createElement("img");
    mark.alt = "";
    mark.src = browser.runtime.getURL("/chip/mark.png");
    eyebrow.append(mark, "Promptizer");

    const title = document.createElement("p");
    title.id = "pz-intro-title";
    title.className = "pz-intro__title";
    title.textContent = `Sharper prompts for ${provider.name}`;

    const description = document.createElement("p");
    description.className = "pz-intro__description";
    description.textContent = "Rewrites rough prompts on your device. You review before sending.";

    const actions = document.createElement("div");
    actions.className = "pz-intro__actions";
    actions.append(
      introButton("Try it", "pz-intro__button--primary", () => this.finish("tried"), "sparkle"),
      introButton("Hide tips", "", () => this.finish("never")),
    );

    body.append(eyebrow, title, description, actions);
    this.card.append(
      beforeAfterArt(provider),
      body,
      iconOnlyButton("close", "Close", () => this.finish("closed")),
    );
    shadow.append(style, this.card);
  }

  mount(): void {
    document.documentElement.append(this.host);
  }

  remove(): void {
    this.finished = true;
    this.host.remove();
  }

  private finish(outcome: SiteIntroOutcome): void {
    if (this.finished) {
      return;
    }
    this.finished = true;
    this.onFinish(outcome);
    this.card.dataset.exit = "true";
    window.setTimeout(() => this.host.remove(), CARD_EXIT_MS);
  }
}

export function startSiteIntro(options: SiteIntroOptions): () => void {
  const provider = matchSiteIntroProvider(window.location.href);
  if (provider === null || window.top !== window) {
    return () => undefined;
  }

  let card: SiteIntroCard | null = null;
  let stopped = false;

  const stopWatching = watchUntilSettled(options.hasComposer, () => {
    if (!options.isEnabled()) {
      return;
    }
    void claimShowing().then((granted) => {
      if (!granted || stopped || !options.isEnabled()) {
        return;
      }
      card = new SiteIntroCard(provider, (outcome) => {
        reportOutcome(outcome);
        card = null;
        if (outcome === "tried") {
          options.onTry();
        }
      });
      card.mount();
    });
  });

  return function stopSiteIntro(): void {
    stopped = true;
    stopWatching();
    card?.remove();
    card = null;
  };
}
