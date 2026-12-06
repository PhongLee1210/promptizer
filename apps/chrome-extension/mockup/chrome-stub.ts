import type { LanguageModelApi, LanguageModelSession, NanoAvailability } from "../src/content/nano";
import { EXTENSION_STORAGE_KEY, readMockupSettings } from "./settings";

type StorageRecord = Record<string, unknown>;
type StorageChanges = Record<string, { oldValue?: unknown; newValue?: unknown }>;
type StorageChangeListener = (changes: StorageChanges, areaName: string) => void;
type DownloadMonitorSetup = (monitor: EventTarget) => void;

const DOWNLOAD_PROGRESS_STEPS = 20;
const MOCK_PROMPT_DELAY_MS = 600;

const ACCOUNT_SESSION_STORAGE_KEY = "promptizer.accountSession";
const SIGNED_IN_STORAGE_KEY = "promptizer.signedIn";
const MOCK_SESSION_LIFETIME_SECONDS = 365 * 24 * 60 * 60;
const MOCK_USER = { id: "mock-user", email: "ada@example.com", name: "Ada Lovelace" };

const settings = readMockupSettings();
const storageKey = EXTENSION_STORAGE_KEY;
const storageListeners = new Set<StorageChangeListener>();

function wait(durationMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, durationMs));
}

function cloneValue<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

function readStore(): StorageRecord {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? "{}") as StorageRecord;
  } catch {
    return {};
  }
}

function notifyStorageListeners(changes: StorageChanges): void {
  setTimeout(() => storageListeners.forEach((listener) => listener(changes, "local")), 0);
}

const localStorageArea = {
  async get(keys?: string | string[] | null): Promise<StorageRecord> {
    const store = readStore();
    if (keys === undefined || keys === null) {
      return store;
    }
    const requested = Array.isArray(keys) ? keys : [keys];
    return Object.fromEntries(requested.filter((key) => key in store).map((key) => [key, store[key]]));
  },
  async set(items: StorageRecord): Promise<void> {
    const store = readStore();
    const changes: StorageChanges = {};
    for (const [key, value] of Object.entries(items)) {
      changes[key] = { oldValue: store[key], newValue: cloneValue(value) };
      store[key] = cloneValue(value);
    }
    localStorage.setItem(storageKey, JSON.stringify(store));
    notifyStorageListeners(changes);
  },
  async remove(keys: string | string[]): Promise<void> {
    const store = readStore();
    const changes: StorageChanges = {};
    for (const key of Array.isArray(keys) ? keys : [keys]) {
      changes[key] = { oldValue: store[key] };
      delete store[key];
    }
    localStorage.setItem(storageKey, JSON.stringify(store));
    notifyStorageListeners(changes);
  },
};

const chromeStub = {
  runtime: {
    id: "promptizer-mockup",
    getURL: (path: string) => new URL(path, location.origin).href,
  },
  storage: {
    local: localStorageArea,
    onChanged: {
      addListener: (listener: StorageChangeListener) => storageListeners.add(listener),
      removeListener: (listener: StorageChangeListener) => storageListeners.delete(listener),
    },
  },
  tabs: {
    async query() {
      return [{ id: 1, active: true, url: settings.activeTabUrl }];
    },
    async create({ url }: { url: string }) {
      window.open(url, "_blank", "noopener");
      return { id: 2, url };
    },
  },
};

let modelAvailability: NanoAvailability = settings.availability;

function applyAccountPreview(): void {
  const store = readStore();
  if (settings.account === "signed-in") {
    store[ACCOUNT_SESSION_STORAGE_KEY] = {
      accessToken: "mock-access-token",
      refreshToken: "mock-refresh-token",
      expiresAt: Math.floor(Date.now() / 1000) + MOCK_SESSION_LIFETIME_SECONDS,
      user: MOCK_USER,
    };
    store[SIGNED_IN_STORAGE_KEY] = true;
  } else {
    delete store[ACCOUNT_SESSION_STORAGE_KEY];
    delete store[SIGNED_IN_STORAGE_KEY];
  }
  localStorage.setItem(storageKey, JSON.stringify(store));
}

applyAccountPreview();

async function simulateDownload(setupMonitor: DownloadMonitorSetup | undefined): Promise<void> {
  modelAvailability = "downloading";
  const monitor = new EventTarget();
  setupMonitor?.(monitor);
  for (let step = 1; step <= DOWNLOAD_PROGRESS_STEPS; step += 1) {
    await wait(settings.downloadDurationMs / DOWNLOAD_PROGRESS_STEPS);
    monitor.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: step / DOWNLOAD_PROGRESS_STEPS }));
  }
  modelAvailability = "available";
}

function createMockSession(): LanguageModelSession {
  const session: LanguageModelSession = {
    async prompt(input) {
      await wait(MOCK_PROMPT_DELAY_MS);
      return input.trim();
    },
    async clone() {
      return session;
    },
    destroy() {},
  };
  return session;
}

const languageModelStub: LanguageModelApi = {
  async availability() {
    return modelAvailability;
  },
  async create(options) {
    if (modelAvailability === "unavailable") {
      throw new DOMException("The on-device model is unavailable in this mockup.", "NotSupportedError");
    }
    if (modelAvailability !== "available") {
      await simulateDownload(options.monitor as DownloadMonitorSetup | undefined);
    }
    return createMockSession();
  },
};

window.addEventListener("storage", (event) => {
  if (event.key !== storageKey) {
    return;
  }
  const previous = JSON.parse(event.oldValue ?? "{}") as StorageRecord;
  const next = JSON.parse(event.newValue ?? "{}") as StorageRecord;
  const changes: StorageChanges = {};
  for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
    if (JSON.stringify(previous[key]) !== JSON.stringify(next[key])) {
      changes[key] = { oldValue: previous[key], newValue: next[key] };
    }
  }
  if (Object.keys(changes).length > 0) {
    notifyStorageListeners(changes);
  }
});

Object.defineProperty(globalThis, "chrome", { value: chromeStub, configurable: true, writable: true });
Object.defineProperty(globalThis, "LanguageModel", { value: languageModelStub, configurable: true, writable: true });
