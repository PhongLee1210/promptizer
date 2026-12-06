export const CHIP_FEATURES = ["grammar", "shorten", "translate", "tone"] as const;

export type ChipFeature = (typeof CHIP_FEATURES)[number];

export type ChipFeatures = Record<ChipFeature, boolean>;

export type NanoSetupStatus = "unknown" | "ready" | "needs-download" | "downloading" | "unsupported";

export interface NanoState {
  status: NanoSetupStatus;
  percent: number;
}

export const STORAGE_SCHEMA = 6;

export interface PopupState {
  schema: number;
  globalEnabled: boolean;
  features: ChipFeatures;
  railCollapsed: Record<string, boolean>;
  nano: NanoState;
}

export function defaultNanoState(): NanoState {
  return { status: "unknown", percent: 0 };
}

export function nanoStatusLabel(nano: NanoState): string {
  switch (nano.status) {
    case "ready":
      return "Ready";
    case "downloading":
      return `Downloading ${nano.percent}%`;
    case "needs-download":
      return "Download needed";
    case "unsupported":
      return "Not available here";
    default:
      return "Checking";
  }
}

export function defaultChipFeatures(): ChipFeatures {
  return { grammar: true, shorten: true, translate: true, tone: true };
}

export function defaultPopupState(): PopupState {
  return {
    schema: STORAGE_SCHEMA,
    globalEnabled: true,
    features: defaultChipFeatures(),
    railCollapsed: {},
    nano: defaultNanoState(),
  };
}
