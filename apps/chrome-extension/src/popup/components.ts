import { browser } from "wxt/browser";
import { el, iconEl } from "./dom";
import type { IconName } from "../utils/icons";
import type { NanoStatusTone } from "./state-types";

export function brandLogo(): HTMLImageElement {
  return el("img", { class: "pz-brand-logo", alt: "", src: browser.runtime.getURL("/icon/32.png") });
}

function isDisabled(node: HTMLElement): boolean {
  return node.getAttribute("aria-disabled") === "true";
}

function isBusy(node: HTMLElement): boolean {
  return node.getAttribute("aria-busy") === "true";
}

const STATUS_GLYPHS: Record<NanoStatusTone, IconName | undefined> = {
  ready: "check",
  busy: undefined,
  warning: "warning",
};

const STATUS_GLYPH_SIZE = 12;

export function statusLine(): { node: HTMLSpanElement; update(tone: NanoStatusTone, text: string): void } {
  const glyph = el("span", { class: "pz-status-line__glyph", "aria-hidden": "true" });
  const value = el("span", { class: "pz-status-line__value pz-num" });
  const node = el("span", { class: "pz-status-line", role: "status" }, [glyph, value]);
  let shownTone: NanoStatusTone | undefined;

  function update(tone: NanoStatusTone, text: string): void {
    node.dataset.tone = tone;
    value.textContent = text;
    if (tone === shownTone) {
      return;
    }
    const glyphIcon = STATUS_GLYPHS[tone];
    glyph.replaceChildren(
      glyphIcon === undefined ? el("span", { class: "pz-status-line__dot" }) : iconEl(glyphIcon, STATUS_GLYPH_SIZE),
    );
    shownTone = tone;
  }

  return { node, update };
}

export function iconButton(options: {
  iconName: IconName;
  label: string;
  size?: number;
  extraClass?: string;
  iconClass?: string;
  disabled?: boolean;
  onClick: () => void;
}): HTMLButtonElement {
  const glyph = iconEl(options.iconName, options.size ?? 20);
  if (options.iconClass !== undefined) {
    glyph.setAttribute("class", options.iconClass);
  }
  const node = el(
    "button",
    {
      class: ["pz-icon-button", "pz-control", options.extraClass ?? ""].filter(Boolean).join(" "),
      "aria-label": options.label,
      "aria-disabled": options.disabled === true ? "true" : undefined,
    },
    [glyph],
  );
  node.addEventListener("click", () => {
    if (isDisabled(node)) {
      return;
    }
    options.onClick();
  });
  return node;
}

export function toggle(options: {
  id: string;
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}): HTMLButtonElement {
  const button = el(
    "button",
    {
      id: options.id,
      role: "switch",
      "aria-checked": String(options.checked),
      "aria-label": options.label,
      class: "pz-toggle pz-control",
      "aria-disabled": options.disabled === true ? "true" : undefined,
    },
    [el("span", { class: "pz-toggle__knob" })],
  );
  button.addEventListener("click", () => {
    if (isDisabled(button)) {
      return;
    }
    const next = button.getAttribute("aria-checked") !== "true";
    button.setAttribute("aria-checked", String(next));
    options.onChange(next);
  });
  return button;
}

export function button(options: {
  label: string;
  variant?: "primary" | "outline" | "text" | "dashed" | "danger";
  iconName?: IconName;
  compact?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}): HTMLButtonElement {
  const variant = options.variant ?? "primary";
  const children: (Node | string)[] = [];
  if (options.iconName !== undefined) {
    children.push(iconEl(options.iconName, 16));
  }
  children.push(
    el("span", { class: "pz-button__label" }, [options.label]),
    el("span", { class: "pz-button__spinner", "aria-hidden": "true" }),
  );
  const node = el(
    "button",
    {
      class: [
        "pz-button",
        `pz-button--${variant}`,
        "pz-control",
        variant === "primary" ? "pz-control--filled" : "",
        options.compact === true ? "pz-button--compact" : "",
      ]
        .filter(Boolean)
        .join(" "),
      "aria-disabled": options.disabled === true ? "true" : undefined,
    },
    children,
  );
  activateUnlessBlocked(node, options.onClick);
  return node;
}

export type SurfaceButtonTone = "brand" | "neutral" | "danger";

const SURFACE_TILE_ICON_SIZE = 14;
const COMPACT_SURFACE_TILE_ICON_SIZE = 12;

export function surfaceButton(options: {
  label: string;
  iconName: IconName;
  tone?: SurfaceButtonTone;
  compact?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
}): HTMLButtonElement {
  const tileIconSize = options.compact === true ? COMPACT_SURFACE_TILE_ICON_SIZE : SURFACE_TILE_ICON_SIZE;
  const node = el(
    "button",
    {
      class: [
        "pz-button",
        "pz-surface-button",
        "pz-control",
        options.compact === true ? "pz-surface-button--compact" : "",
      ]
        .filter(Boolean)
        .join(" "),
      type: options.type ?? "button",
      "data-tone": options.tone ?? "neutral",
    },
    [
      el("span", { class: "pz-button__label" }, [options.label]),
      el("span", { class: "pz-surface-button__tile", "aria-hidden": "true" }, [iconEl(options.iconName, tileIconSize)]),
      el("span", { class: "pz-button__spinner", "aria-hidden": "true" }),
    ],
  );
  activateUnlessBlocked(node, options.onClick);
  return node;
}

function activateUnlessBlocked(node: HTMLButtonElement, onClick: (() => void) | undefined): void {
  if (onClick === undefined) {
    return;
  }
  node.addEventListener("click", () => {
    if (isDisabled(node) || isBusy(node)) {
      return;
    }
    onClick();
  });
}

export function setButtonBusy(node: HTMLButtonElement, busy: boolean): void {
  if (busy) {
    node.setAttribute("aria-busy", "true");
  } else {
    node.removeAttribute("aria-busy");
  }
}

export function settingRow(options: { label: string; sublabel?: string; control: HTMLElement }): HTMLDivElement {
  const labelChildren: (Node | string)[] = [el("span", { class: "pz-body" }, [options.label])];
  if (options.sublabel !== undefined) {
    labelChildren.push(el("span", { class: "pz-caption pz-text-muted" }, [options.sublabel]));
  }
  return el("div", { class: `pz-setting-row${options.sublabel === undefined ? " pz-setting-row--single" : ""}` }, [
    el("div", { class: "pz-setting-row__label" }, labelChildren),
    options.control,
  ]);
}

export function banner(options: {
  kind: "warning" | "danger" | "info";
  text: string;
  action?: HTMLElement;
}): HTMLDivElement {
  const children: (Node | string)[] = [
    iconEl(options.kind === "danger" ? "error" : options.kind === "warning" ? "warning" : "info", 18),
    el("span", { class: "pz-body" }, [options.text]),
  ];
  if (options.action !== undefined) {
    children.push(options.action);
  }
  return el(
    "div",
    { class: `pz-banner pz-banner--${options.kind}`, role: options.kind === "danger" ? "alert" : "status" },
    children,
  );
}

export function footerNote(text: string): HTMLParagraphElement {
  return el("p", { class: "pz-footer-note pz-micro" }, [text]);
}

export function liveRegion(): HTMLDivElement {
  return el("div", { class: "pz-visually-hidden", "aria-live": "polite", id: "pz-live-region" });
}

export function headerSub(options: { title: string; count?: string; action?: HTMLElement }): HTMLDivElement {
  const children: (Node | string)[] = [el("h1", { class: "pz-header" }, [options.title])];
  const trailing: Node[] = [];
  if (options.count !== undefined) {
    trailing.push(el("span", { class: "pz-caption pz-text-muted" }, [options.count]));
  }
  if (options.action !== undefined) {
    trailing.push(options.action);
  }
  if (trailing.length > 0) {
    children.push(el("div", { class: "pz-header-sub__trailing" }, trailing));
  }
  return el("div", { class: "pz-header-sub" }, children);
}

export function navItem(options: {
  iconNode: Element;
  label: string;
  current?: boolean;
  onClick: () => void;
}): HTMLButtonElement {
  const node = el(
    "button",
    {
      class: "pz-nav-item pz-control",
      "aria-label": options.label,
      title: options.label,
      "aria-current": options.current === true ? "page" : undefined,
    },
    [options.iconNode],
  );
  node.addEventListener("click", options.onClick);
  return node;
}

export function screenShell(header: HTMLElement, body: (Node | string)[], modifier?: string): HTMLDivElement {
  return el("div", { class: `pz-screen${modifier === undefined ? "" : ` pz-screen--${modifier}`}` }, [
    header,
    el("div", { class: "pz-screen__body" }, body),
  ]);
}

export function sectionHeading(title: string, caption?: string, trailing?: HTMLElement): HTMLDivElement {
  const titleRow: Node[] = [el("p", { class: "pz-overline pz-text-muted" }, [title])];
  if (trailing !== undefined) {
    titleRow.push(trailing);
  }
  const children: Node[] = [el("div", { class: "pz-section-heading__row" }, titleRow)];
  if (caption !== undefined) {
    children.push(el("p", { class: "pz-caption pz-text-muted" }, [caption]));
  }
  return el("div", { class: "pz-section-heading" }, children);
}

export function settingsGroup(heading: HTMLElement, rows: HTMLElement[]): HTMLDivElement {
  return el("div", { class: "pz-group" }, [heading, el("div", { class: "pz-list" }, rows)]);
}
