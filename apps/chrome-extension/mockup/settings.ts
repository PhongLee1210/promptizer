import type { NanoAvailability } from "../src/content/nano";

export type FrameCorners = "square" | "mac";
export type AccountPreview = "signed-out" | "signed-in";

export interface MockupSettings {
  availability: NanoAvailability;
  account: AccountPreview;
  activeTabUrl: string;
  downloadDurationMs: number;
  frameCorners: FrameCorners;
  outlines: boolean;
  zoom: number;
}

const SETTINGS_KEY = "pz-mockup.settings";
export const EXTENSION_STORAGE_KEY = "pz-mockup.extension-storage";
const POPUP_CACHE_KEY = "promptizer.popupState";

const DEFAULT_SETTINGS: MockupSettings = {
  availability: "available",
  account: "signed-out",
  activeTabUrl: "https://chatgpt.com/",
  downloadDurationMs: 4000,
  frameCorners: "mac",
  outlines: false,
  zoom: 1,
};

export function readMockupSettings(): MockupSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") as Partial<MockupSettings>;
    return { ...DEFAULT_SETTINGS, ...stored };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeMockupSettings(settings: MockupSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function resetExtensionStorage(): void {
  localStorage.removeItem(EXTENSION_STORAGE_KEY);
  localStorage.removeItem(POPUP_CACHE_KEY);
}
