import { browser } from "wxt/browser";
import { defaultChipFeatures, type ChipFeatures } from "../popup/state-types";

const STORAGE_KEY = "popupState";

interface StoredPopupState {
  readonly globalEnabled?: boolean;
  readonly features?: Partial<ChipFeatures>;
}

function globalEnabledFrom(state: StoredPopupState | undefined): boolean {
  return state?.globalEnabled ?? true;
}

function chipFeaturesFrom(state: StoredPopupState | undefined): ChipFeatures {
  return { ...defaultChipFeatures(), ...state?.features };
}

async function readStoredPopupState(): Promise<StoredPopupState | undefined> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  return stored[STORAGE_KEY] as StoredPopupState | undefined;
}

function onStoredPopupStateChanged(callback: (state: StoredPopupState | undefined) => void): () => void {
  const listener = (changes: Record<string, { newValue?: unknown }>, areaName: string) => {
    if (areaName !== "local") {
      return;
    }
    const change = changes[STORAGE_KEY];
    if (change === undefined) {
      return;
    }
    callback(change.newValue as StoredPopupState | undefined);
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}

export async function isGloballyEnabled(): Promise<boolean> {
  return globalEnabledFrom(await readStoredPopupState());
}

export async function disableGlobally(): Promise<void> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  const state = (stored[STORAGE_KEY] as Record<string, unknown> | undefined) ?? {};
  await browser.storage.local.set({ [STORAGE_KEY]: { ...state, globalEnabled: false } });
}

export function onGlobalEnabledChanged(callback: (enabled: boolean) => void): () => void {
  return onStoredPopupStateChanged((state) => callback(globalEnabledFrom(state)));
}

export async function readChipFeatures(): Promise<ChipFeatures> {
  return chipFeaturesFrom(await readStoredPopupState());
}

export function onChipFeaturesChanged(callback: (features: ChipFeatures) => void): () => void {
  return onStoredPopupStateChanged((state) => callback(chipFeaturesFrom(state)));
}
