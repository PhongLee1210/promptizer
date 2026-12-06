import {
  readMockupSettings,
  resetExtensionStorage,
  writeMockupSettings,
  type AccountPreview,
  type FrameCorners,
  type MockupSettings,
} from "./settings";
import type { NanoAvailability } from "../src/content/nano";

const OUTLINE_STYLE_ID = "pz-mockup-outlines";
const OUTLINE_CSS = "* { outline: 1px solid rgb(255 64 129 / 0.45) !important; }";
const POPUP_HEIGHT_TOKEN = "--pz-size-popup-height";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`Mockup element missing: ${selector}`);
  }
  return element;
}

const form = requireElement<HTMLFormElement>("#controls");
const frame = requireElement<HTMLIFrameElement>("#popup-frame");
const bubble = requireElement<HTMLElement>("#bubble");
const viewport = requireElement<HTMLElement>("#viewport");
const omnibox = requireElement<HTMLElement>("#omnibox");

let settings = readMockupSettings();

function field<T extends HTMLInputElement | HTMLSelectElement>(name: keyof MockupSettings): T {
  return form.elements.namedItem(name) as T;
}

function fillForm(): void {
  field<HTMLSelectElement>("availability").value = settings.availability;
  field<HTMLSelectElement>("account").value = settings.account;
  field<HTMLInputElement>("activeTabUrl").value = settings.activeTabUrl;
  field<HTMLSelectElement>("frameCorners").value = settings.frameCorners;
  field<HTMLSelectElement>("zoom").value = String(settings.zoom);
  field<HTMLInputElement>("outlines").checked = settings.outlines;
}

function readForm(): MockupSettings {
  return {
    ...settings,
    availability: field<HTMLSelectElement>("availability").value as NanoAvailability,
    account: field<HTMLSelectElement>("account").value as AccountPreview,
    activeTabUrl: field<HTMLInputElement>("activeTabUrl").value,
    frameCorners: field<HTMLSelectElement>("frameCorners").value as FrameCorners,
    zoom: Number(field<HTMLSelectElement>("zoom").value),
    outlines: field<HTMLInputElement>("outlines").checked,
  };
}

function applyOutlines(): void {
  const popupDocument = frame.contentDocument;
  if (popupDocument === null) {
    return;
  }
  popupDocument.getElementById(OUTLINE_STYLE_ID)?.remove();
  if (settings.outlines) {
    const style = popupDocument.createElement("style");
    style.id = OUTLINE_STYLE_ID;
    style.textContent = OUTLINE_CSS;
    popupDocument.head.append(style);
  }
}

function syncPopupHeight(): void {
  const popupBody = frame.contentDocument?.body;
  if (popupBody === undefined) {
    return;
  }
  const height = getComputedStyle(popupBody).getPropertyValue(POPUP_HEIGHT_TOKEN).trim();
  if (height !== "") {
    viewport.style.setProperty("--popup-height", height);
  }
}

function applyShellSettings(): void {
  bubble.dataset.corners = settings.frameCorners;
  viewport.style.setProperty("--zoom", String(settings.zoom));
  omnibox.textContent = settings.activeTabUrl;
  applyOutlines();
}

function reloadPopup(): void {
  frame.contentWindow?.location.reload();
}

form.addEventListener("change", (event) => {
  const previous = settings;
  settings = readForm();
  writeMockupSettings(settings);
  applyShellSettings();
  const changedName = (event.target as HTMLInputElement).name;
  const popupFacing: (keyof MockupSettings)[] = ["availability", "account", "activeTabUrl"];
  if (popupFacing.some((name) => name === changedName && previous[name] !== settings[name])) {
    reloadPopup();
  }
});

requireElement<HTMLButtonElement>("#reload").addEventListener("click", reloadPopup);
requireElement<HTMLButtonElement>("#reset").addEventListener("click", () => {
  resetExtensionStorage();
  reloadPopup();
});

frame.addEventListener("load", () => {
  syncPopupHeight();
  applyOutlines();
});

viewport.style.setProperty("--popup-height", "600px");
fillForm();
applyShellSettings();
