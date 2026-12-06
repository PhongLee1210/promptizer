import { browser } from "wxt/browser";
import { el, iconEl } from "../dom";
import { banner, footerNote, headerSub, screenShell, setButtonBusy, statusLine, surfaceButton } from "../components";
import { nanoStatusLabel, nanoStatusTone, type NanoState } from "../state-types";
import type { Dispatch } from "../types";

interface SetupStep {
  title: string;
  detail: string;
  copyValue?: string;
  shot?: { src: ShotPath; alt: string };
}

type ShotPath =
  "/guide/step-version.png" | "/guide/step-find-flag.png" | "/guide/step-enable-flag.png" | "/guide/step-relaunch.png";

const ABOUT_PAGE = "chrome://settings/help";
const PROMPT_API_FLAG = "chrome://flags/#prompt-api";
const COMPONENTS_PAGE = "chrome://components";

const SETUP_STEPS: SetupStep[] = [
  {
    title: "Check your Chrome version",
    detail: "Built-in AI needs Chrome 138 or newer. The version sits under the update status.",
    copyValue: ABOUT_PAGE,
    shot: {
      src: "/guide/step-version.png",
      alt: "The About Chrome page showing the version number under Google Chrome",
    },
  },
  {
    title: "Find the Prompt API flag",
    detail:
      'Paste this address, then search for "prompt-api". On Chrome 138 to 156 the flag is named prompt-api-for-gemini-nano instead.',
    copyValue: PROMPT_API_FLAG,
    shot: {
      src: "/guide/step-find-flag.png",
      alt: 'The flags page filtered to "prompt-api", with the Prompt API row showing',
    },
  },
  {
    title: "Switch the dropdown to Enabled",
    detail: "The row turns blue once it is no longer on Default.",
    shot: { src: "/guide/step-enable-flag.png", alt: "The Prompt API flag row with its dropdown set to Enabled" },
  },
  {
    title: "Relaunch Chrome",
    detail: "The flag only takes effect after the restart. Chrome reopens your tabs.",
    shot: { src: "/guide/step-relaunch.png", alt: "The relaunch bar at the bottom of the flags page" },
  },
  {
    title: "Download the model",
    detail:
      "Press Download model below and leave Chrome open. Gemini Nano needs several gigabytes of free disk space and an unmetered connection.",
  },
  {
    title: "Still stuck? Check the component",
    detail: 'Paste this address and look for "Optimization Guide On Device Model" with a version other than 0.0.0.0.',
    copyValue: COMPONENTS_PAGE,
  },
];

let stepsOpenChoice: boolean | undefined;

function copyAction(value: string, dispatch: Dispatch): HTMLElement {
  return surfaceButton({
    label: "Copy",
    iconName: "copy",
    compact: true,
    onClick: () => {
      void navigator.clipboard
        ?.writeText(value)
        .then(() => dispatch.announce(`${value} copied`))
        .catch(() => dispatch.announce("Copy failed. Select the address and copy it by hand."));
    },
  });
}

function stepRow(step: SetupStep, index: number, dispatch: Dispatch): HTMLElement {
  const body: (Node | string)[] = [
    el("p", { class: "pz-step__title" }, [step.title]),
    el("p", { class: "pz-step__detail" }, [step.detail]),
  ];
  if (step.copyValue !== undefined) {
    body.push(
      el("div", { class: "pz-step__address" }, [
        el("code", { class: "pz-step__code" }, [step.copyValue]),
        copyAction(step.copyValue, dispatch),
      ]),
    );
  }
  if (step.shot !== undefined) {
    body.push(
      el("img", {
        class: "pz-step__shot",
        src: browser.runtime.getURL(step.shot.src),
        alt: step.shot.alt,
        loading: "lazy",
      }),
    );
  }
  return el("li", { class: "pz-step" }, [
    el("span", { class: "pz-step__num pz-num", "aria-hidden": "true" }, [String(index + 1)]),
    el("div", { class: "pz-step__body" }, body),
  ]);
}

function modelActions(dispatch: Dispatch, nano: NanoState): HTMLElement {
  const checkAgain = surfaceButton({
    label: "Check again",
    iconName: "retry",
    onClick: () => void dispatch.refreshNano(),
  });
  if (nano.status === "ready") {
    return el("div", { class: "pz-nano-actions" }, [checkAgain]);
  }
  const download = surfaceButton({
    label: "Download model",
    iconName: "chevron-down",
    tone: "brand",
    onClick: () => void dispatch.startNanoDownload(),
  });
  if (nano.status === "downloading") {
    setButtonBusy(download, true);
    return el("div", { class: "pz-nano-actions" }, [download]);
  }
  return el("div", { class: "pz-nano-actions" }, [checkAgain, download]);
}

function progressRow(nano: NanoState): HTMLElement {
  return el("div", { class: "pz-nano-progress" }, [
    el("div", { class: "pz-progress-track" }, [
      el("div", { class: "pz-progress-fill", style: `width: ${nano.percent}%` }),
    ]),
    el("span", { class: "pz-caption pz-text-muted pz-num" }, [`${nano.percent}%`]),
  ]);
}

function modelCard(dispatch: Dispatch, nano: NanoState): HTMLElement {
  const status = statusLine();
  status.update(nanoStatusTone(nano), nanoStatusLabel(nano));
  const children: HTMLElement[] = [
    el("div", { class: "pz-card-row" }, [
      el("span", { class: "pz-card-row__icon", "aria-hidden": "true" }, [iconEl("device", 16)]),
      el("span", { class: "pz-card-row__text" }, [
        el("span", { class: "pz-card-row__label" }, ["Gemini Nano"]),
        status.node,
      ]),
    ]),
  ];
  if (nano.status === "downloading") {
    children.push(progressRow(nano));
  }
  children.push(modelActions(dispatch, nano));
  return el("div", { class: "pz-raised-card pz-nano-card" }, children);
}

function stepsFold(dispatch: Dispatch, nano: NanoState): HTMLElement {
  const fold = el("details", { class: "pz-steps-fold pz-raised-card" }, [
    el("summary", { class: "pz-steps-fold__summary pz-control" }, [
      el("span", { class: "pz-card-row__text" }, [
        el("span", { class: "pz-card-row__label" }, ["Setup steps"]),
        el("span", { class: "pz-card-row__sublabel" }, ["Once per computer"]),
      ]),
      iconEl("chevron-down", 16),
    ]),
    el(
      "ol",
      { class: "pz-steps" },
      SETUP_STEPS.map((step, index) => stepRow(step, index, dispatch)),
    ),
  ]);
  fold.open = stepsOpenChoice ?? nano.status !== "ready";
  fold.addEventListener("toggle", () => {
    stepsOpenChoice = fold.open;
  });
  return fold;
}

export function renderNanoSetupScreen(dispatch: Dispatch): HTMLElement {
  const nano = dispatch.getState().nano;

  const body: (Node | string)[] = [modelCard(dispatch, nano)];

  if (nano.status === "unsupported") {
    body.push(
      banner({
        kind: "warning",
        text: "Chrome reports no on-device model here. Work through the steps below to turn it on.",
      }),
    );
  }

  body.push(stepsFold(dispatch, nano), footerNote("Chrome blocks links to its own settings, so copy and paste."));

  return screenShell(headerSub({ title: "On-device AI" }), body, "nano-setup");
}
