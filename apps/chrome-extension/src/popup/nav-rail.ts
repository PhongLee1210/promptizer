import { browser } from "wxt/browser";
import { el, iconEl } from "./dom";
import { brandLogo, navItem } from "./components";
import { nanoStatusLabel } from "./state-types";
import type { Dispatch, PopupScreen } from "./types";

const HELP_URL = "https://github.com/PhongLee1210/promptizer#use-the-extension";
const PRIVACY_URL = "https://github.com/PhongLee1210/promptizer#privacy";
const NAV_ICON_SIZE = 20;

interface ScreenItem {
  screen: PopupScreen;
  node: HTMLButtonElement;
}

interface MountedNavRail {
  root: HTMLElement;
  update(): void;
}

const mountedRails = new WeakMap<Dispatch, MountedNavRail>();

function openInTab(url: string): void {
  void browser.tabs.create({ url });
}

function screenItem(dispatch: Dispatch, screen: PopupScreen, iconNode: Element, label: string): ScreenItem {
  const node = navItem({ iconNode, label, onClick: () => dispatch.goTo(screen) });
  node.dataset.navTarget = screen;
  return { screen, node };
}

function linkItem(iconNode: Element, label: string, url: string): HTMLButtonElement {
  return navItem({ iconNode, label, onClick: () => openInTab(url) });
}

function setItemLabel(node: HTMLElement, label: string): void {
  node.setAttribute("aria-label", label);
  node.title = label;
}

function mountNavRail(dispatch: Dispatch): MountedNavRail {
  const home = screenItem(dispatch, "main", brandLogo(), "Promptizer home");
  const features = screenItem(dispatch, "suggestions", iconEl("sliders", NAV_ICON_SIZE), "Features");
  const setup = screenItem(dispatch, "nano-setup", iconEl("sparkle", NAV_ICON_SIZE), "Setup guide");
  const account = screenItem(dispatch, "account", iconEl("account", NAV_ICON_SIZE), "Account");
  const screenItems = [home, features, setup, account];

  const root = el("nav", { class: "pz-nav-rail", "aria-label": "Promptizer sections" }, [
    el("div", { class: "pz-nav-rail__list" }, [home.node, features.node]),
    el("div", { class: "pz-nav-rail__list" }, [
      setup.node,
      linkItem(iconEl("help", NAV_ICON_SIZE), "Help", HELP_URL),
      linkItem(iconEl("shield", NAV_ICON_SIZE), "Privacy", PRIVACY_URL),
      account.node,
    ]),
  ]);

  function update(): void {
    const currentScreen = dispatch.getScreen();
    for (const { screen, node } of screenItems) {
      if (screen === currentScreen) {
        node.setAttribute("aria-current", "page");
      } else {
        node.removeAttribute("aria-current");
      }
    }
    setItemLabel(setup.node, `Setup guide, ${nanoStatusLabel(dispatch.getState().nano)}`);
  }

  return { root, update };
}

export function renderNavRail(dispatch: Dispatch): HTMLElement {
  let mounted = mountedRails.get(dispatch);
  if (mounted === undefined) {
    mounted = mountNavRail(dispatch);
    mountedRails.set(dispatch, mounted);
  }
  mounted.update();
  return mounted.root;
}
