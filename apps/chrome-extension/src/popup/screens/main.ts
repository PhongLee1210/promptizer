import { el, iconEl } from "../dom";
import { footerNote } from "../components";
import { deriveMainView, type MainView } from "../main-view";
import type { IconName } from "../../utils/icons";
import type { Dispatch } from "../types";
import type { NanoState } from "../state-types";

type PowerStep = "off" | "on";
type ModelTone = "ready" | "busy" | "warning";

interface MainScreenModel {
  step: PowerStep;
  percent: number;
  powerLabel: string;
  modelTone: ModelTone;
  modelStatus: string;
  modelBlocksPower: boolean;
  modelNeedsSetup: boolean;
}

interface MountedMainScreen {
  root: HTMLElement;
  update(model: MainScreenModel): void;
}

const RING_RADIUS = 46;
const RING_CENTER = 50;
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const SHAKE_CLASS = "pz-model-bar--shake";
const MODEL_STATUS_GLYPHS: Record<ModelTone, IconName | undefined> = {
  ready: "check",
  busy: undefined,
  warning: "warning",
};

const mountedScreens = new WeakMap<Dispatch, MountedMainScreen>();

function modelStatusFor(nano: NanoState): { tone: ModelTone; status: string } {
  if (nano.status === "downloading") {
    return { tone: "busy", status: `Downloading ${nano.percent}%` };
  }
  if (nano.status === "unsupported") {
    return { tone: "warning", status: "Not available" };
  }
  if (nano.status === "needs-download") {
    return { tone: "warning", status: "Needs download" };
  }
  return { tone: "ready", status: "Ready" };
}

function powerStepFor(view: MainView): PowerStep {
  switch (view.kind) {
    case "active":
      return "on";
    case "paused":
    case "nano-downloading":
    case "nano-setup":
      return "off";
  }
}

function buildModel(dispatch: Dispatch): MainScreenModel {
  const state = dispatch.getState();
  const view = deriveMainView(state);
  const model = modelStatusFor(state.nano);
  const modelBlocksPower = model.tone !== "ready";
  const step = modelBlocksPower ? "off" : powerStepFor(view);
  const percent = step === "on" ? 100 : 0;
  const powerLabels: Record<PowerStep, string> = { on: "On", off: "Off" };
  return {
    step,
    percent,
    powerLabel: powerLabels[step],
    modelTone: model.tone,
    modelStatus: model.status,
    modelBlocksPower,
    modelNeedsSetup: model.tone === "warning",
  };
}

function ringCircle(className: string): SVGCircleElement {
  const circle = document.createElementNS(SVG_NAMESPACE, "circle");
  circle.setAttribute("class", className);
  circle.setAttribute("cx", String(RING_CENTER));
  circle.setAttribute("cy", String(RING_CENTER));
  circle.setAttribute("r", String(RING_RADIUS));
  circle.setAttribute("pathLength", "100");
  return circle;
}

function powerRing(): SVGSVGElement {
  const ring = document.createElementNS(SVG_NAMESPACE, "svg");
  ring.setAttribute("class", "pz-power__ring");
  ring.setAttribute("viewBox", "0 0 100 100");
  ring.setAttribute("aria-hidden", "true");
  ring.append(ringCircle("pz-power__track"), ringCircle("pz-power__progress"));
  return ring;
}

function powerControl(
  dispatch: Dispatch,
  rejectBlockedPress: () => boolean,
): { node: HTMLButtonElement; label: HTMLElement } {
  const label = el("span", { class: "pz-power__label pz-num" });
  const node = el("button", { class: "pz-power", type: "button" }, [
    powerRing(),
    el("span", { class: "pz-power__face" }, [iconEl("power", 30), label]),
  ]);
  node.addEventListener("click", async () => {
    if (rejectBlockedPress()) {
      return;
    }
    const wasEnabled = dispatch.getState().globalEnabled;
    await dispatch.updateState((state) => ({ ...state, globalEnabled: !state.globalEnabled }));
    dispatch.announce(wasEnabled ? "Suggestions paused" : "Suggestions active");
  });
  return { node, label };
}

function modelBar(dispatch: Dispatch): {
  node: HTMLElement;
  update(tone: ModelTone, status: string): void;
  shake(): void;
} {
  const glyph = el("span", { class: "pz-model-bar__glyph", "aria-hidden": "true" });
  const value = el("span", { class: "pz-model-bar__value pz-num" });
  const status = el("span", { class: "pz-model-bar__status", role: "status" }, [glyph, value]);
  const settingsButton = el(
    "button",
    { class: "pz-model-bar__settings", type: "button", "aria-label": "Model settings", title: "Model settings" },
    [iconEl("sliders", 16)],
  );
  settingsButton.addEventListener("click", () => dispatch.goTo("nano-setup"));
  const node = el("div", { class: "pz-model-bar" }, [
    el("span", { class: "pz-model-bar__icon", "aria-hidden": "true" }, [iconEl("device", 18)]),
    el("span", { class: "pz-model-bar__text" }, [el("span", { class: "pz-model-bar__name" }, ["Gemini Nano"]), status]),
    settingsButton,
  ]);
  node.addEventListener("animationend", () => node.classList.remove(SHAKE_CLASS));
  let shownTone: ModelTone | undefined;

  function update(tone: ModelTone, statusText: string): void {
    status.dataset.tone = tone;
    value.textContent = statusText;
    if (tone === shownTone) {
      return;
    }
    const glyphIcon = MODEL_STATUS_GLYPHS[tone];
    glyph.replaceChildren(glyphIcon === undefined ? el("span", { class: "pz-model-bar__dot" }) : iconEl(glyphIcon, 12));
    shownTone = tone;
  }

  function shake(): void {
    node.classList.remove(SHAKE_CLASS);
    void node.offsetWidth;
    node.classList.add(SHAKE_CLASS);
  }

  return { node, update, shake };
}

function mountMainScreen(dispatch: Dispatch): MountedMainScreen {
  let modelBlocksPower = false;
  const header = modelBar(dispatch);
  const power = powerControl(dispatch, () => {
    if (!modelBlocksPower) {
      return false;
    }
    header.shake();
    dispatch.announce("Gemini Nano isn't ready. Open model settings to set it up");
    return true;
  });
  const setupLink = el("button", { class: "pz-main__setup-link", type: "button" }, ["Show setup steps"]);
  setupLink.addEventListener("click", () => dispatch.goTo("nano-setup"));

  const root = el("div", { class: "pz-screen pz-screen--main" }, [
    el("header", { class: "pz-main__header" }, [header.node]),
    el("div", { class: "pz-main__stage" }, [power.node]),
    el("div", { class: "pz-main__footer" }, [setupLink, footerNote("Runs on-device. Nothing leaves your computer.")]),
  ]);

  function update(next: MainScreenModel): void {
    modelBlocksPower = next.modelBlocksPower;
    root.dataset.step = next.step;
    root.style.setProperty("--pz-power-progress", String(next.percent));
    power.node.setAttribute("aria-pressed", String(next.step !== "off"));
    power.node.setAttribute("aria-label", next.step === "off" ? "Turn suggestions on" : "Turn suggestions off");
    power.label.textContent = next.powerLabel;
    setupLink.dataset.visible = String(next.modelNeedsSetup);
    setupLink.tabIndex = next.modelNeedsSetup ? 0 : -1;
    header.update(next.modelTone, next.modelStatus);
  }

  return { root, update };
}

export function renderMainScreen(dispatch: Dispatch): HTMLElement {
  let mounted = mountedScreens.get(dispatch);
  if (mounted === undefined) {
    mounted = mountMainScreen(dispatch);
    mountedScreens.set(dispatch, mounted);
  }
  mounted.update(buildModel(dispatch));
  return mounted.root;
}
