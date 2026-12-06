export interface PlatformEntry {
  id: string;
  label: string;
  hostname: string;
  enabled: boolean;
  builtin: boolean;
}

export type SuggestMode = "live" | "onRequest";

export type SuggestCategory = "clarity" | "gap" | "conflict";

export interface SuggestSettings {
  mode: SuggestMode;
  categories: Record<SuggestCategory, boolean>;
  underlines: boolean;
}

export type NanoSetupStatus = "unknown" | "ready" | "needs-download" | "downloading" | "unsupported";

export interface NanoState {
  status: NanoSetupStatus;
  percent: number;
}

export const STORAGE_SCHEMA = 4;

export interface PopupState {
  schema: number;
  globalEnabled: boolean;
  platforms: PlatformEntry[];
  suggest: SuggestSettings;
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

export function defaultSuggestSettings(): SuggestSettings {
  return {
    mode: "live",
    categories: { clarity: true, gap: true, conflict: true },
    underlines: true,
  };
}

export function allCategoriesOff(settings: SuggestSettings): boolean {
  return !settings.categories.clarity && !settings.categories.gap && !settings.categories.conflict;
}

export function defaultPopupState(): PopupState {
  return {
    schema: STORAGE_SCHEMA,
    globalEnabled: true,
    suggest: defaultSuggestSettings(),
    railCollapsed: {},
    nano: defaultNanoState(),
    platforms: [],
  };
}
