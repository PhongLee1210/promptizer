import { browser } from "wxt/browser";
import { defaultPopupState, STORAGE_SCHEMA, type PopupState } from "./state-types";

const STORAGE_KEY = "popupState";
const CACHE_KEY = "promptizer.popupState";

function migrate(stored: Partial<PopupState> | undefined): PopupState {
  const defaults = defaultPopupState();
  if (stored === undefined) {
    return defaults;
  }
  return {
    schema: STORAGE_SCHEMA,
    globalEnabled: stored.globalEnabled ?? defaults.globalEnabled,
    suggest: {
      mode: stored.suggest?.mode ?? defaults.suggest.mode,
      underlines: stored.suggest?.underlines ?? defaults.suggest.underlines,
      categories: { ...defaults.suggest.categories, ...stored.suggest?.categories },
    },
    railCollapsed: stored.railCollapsed ?? defaults.railCollapsed,
    nano: { ...defaults.nano, ...stored.nano },
  };
}

export function readCachedState(): PopupState | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw === null ? undefined : migrate(JSON.parse(raw) as Partial<PopupState>);
  } catch {
    return undefined;
  }
}

function writeCachedState(state: PopupState): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  } catch {
    return;
  }
}

export async function loadPopupState(): Promise<PopupState> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  const existing = stored[STORAGE_KEY] as Partial<PopupState> | undefined;
  const state = migrate(existing);
  if (existing?.schema !== STORAGE_SCHEMA) {
    await savePopupState(state);
  } else {
    writeCachedState(state);
  }
  return state;
}

export async function savePopupState(state: PopupState): Promise<void> {
  writeCachedState(state);
  await browser.storage.local.set({ [STORAGE_KEY]: state });
}

export function onPopupStateChanged(callback: (state: PopupState) => void): () => void {
  const listener = (changes: Record<string, { newValue?: unknown; oldValue?: unknown }>, areaName: string) => {
    if (areaName !== "local") {
      return;
    }
    const change = changes[STORAGE_KEY];
    if (change !== undefined) {
      callback(migrate(change.newValue as Partial<PopupState> | undefined));
    }
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}
