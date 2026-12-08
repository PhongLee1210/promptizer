import { browser } from "wxt/browser";

export const CLAIM_SITE_INTRO_MESSAGE_TYPE = "promptizer:claim-site-intro";
export const REPORT_SITE_INTRO_MESSAGE_TYPE = "promptizer:report-site-intro";

export const SITE_INTRO_MAX_SHOWS = 2;
export const SITE_INTRO_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

const LEDGER_STORAGE_KEY = "promptizer.siteIntro";

export type SiteIntroOutcome = "tried" | "never" | "closed";

export interface ClaimSiteIntroMessage {
  type: typeof CLAIM_SITE_INTRO_MESSAGE_TYPE;
}

export interface ReportSiteIntroMessage {
  type: typeof REPORT_SITE_INTRO_MESSAGE_TYPE;
  outcome: SiteIntroOutcome;
}

export interface SiteIntroLedger {
  readonly shown: number;
  readonly lastShownAt: number;
  readonly retired: boolean;
}

const UNSEEN_LEDGER: SiteIntroLedger = { shown: 0, lastShownAt: 0, retired: false };

const SITE_INTRO_OUTCOMES: readonly SiteIntroOutcome[] = ["tried", "never", "closed"];

function hasMessageType(value: unknown, type: string): boolean {
  return typeof value === "object" && value !== null && (value as { type?: unknown }).type === type;
}

export function isClaimSiteIntroMessage(value: unknown): value is ClaimSiteIntroMessage {
  return hasMessageType(value, CLAIM_SITE_INTRO_MESSAGE_TYPE);
}

export function isReportSiteIntroMessage(value: unknown): value is ReportSiteIntroMessage {
  return (
    hasMessageType(value, REPORT_SITE_INTRO_MESSAGE_TYPE) &&
    SITE_INTRO_OUTCOMES.includes((value as { outcome?: unknown }).outcome as SiteIntroOutcome)
  );
}

function asLedger(value: unknown): SiteIntroLedger {
  if (typeof value !== "object" || value === null) {
    return UNSEEN_LEDGER;
  }
  const candidate = value as Partial<Record<keyof SiteIntroLedger, unknown>>;
  if (
    typeof candidate.shown !== "number" ||
    typeof candidate.lastShownAt !== "number" ||
    typeof candidate.retired !== "boolean"
  ) {
    return UNSEEN_LEDGER;
  }
  return { shown: candidate.shown, lastShownAt: candidate.lastShownAt, retired: candidate.retired };
}

async function readLedger(): Promise<SiteIntroLedger> {
  const stored = await browser.storage.local.get(LEDGER_STORAGE_KEY);
  return asLedger(stored[LEDGER_STORAGE_KEY]);
}

async function writeLedger(ledger: SiteIntroLedger): Promise<void> {
  await browser.storage.local.set({ [LEDGER_STORAGE_KEY]: ledger });
}

export function canShowSiteIntro(ledger: SiteIntroLedger, now: number): boolean {
  if (ledger.retired || ledger.shown >= SITE_INTRO_MAX_SHOWS) {
    return false;
  }
  const sinceLastShown = now - ledger.lastShownAt;
  return ledger.lastShownAt === 0 || sinceLastShown < 0 || sinceLastShown >= SITE_INTRO_COOLDOWN_MS;
}

let pendingLedgerChange: Promise<unknown> = Promise.resolve();

function serially<T>(task: () => Promise<T>): Promise<T> {
  const run = pendingLedgerChange.then(task);
  pendingLedgerChange = run.catch(() => undefined);
  return run;
}

export function claimSiteIntro(now = Date.now()): Promise<boolean> {
  return serially(async () => {
    const ledger = await readLedger();
    if (!canShowSiteIntro(ledger, now)) {
      return false;
    }
    await writeLedger({ ...ledger, shown: ledger.shown + 1, lastShownAt: now });
    return true;
  });
}

export function recordSiteIntroOutcome(outcome: SiteIntroOutcome): Promise<void> {
  return serially(async () => {
    if (outcome === "closed") {
      return;
    }
    const ledger = await readLedger();
    if (!ledger.retired) {
      await writeLedger({ ...ledger, retired: true });
    }
  });
}
