import { el, iconEl } from "../dom";
import { footerNote, headerSub, screenShell, toggle } from "../components";
import type { ChipFeature, ChipFeatures } from "../state-types";
import type { IconName } from "../../utils/icons";
import type { Dispatch } from "../types";

interface FeatureDescription {
  label: string;
  sublabel: string;
  iconName: IconName;
}

interface SwitchableFeature extends FeatureDescription {
  id: ChipFeature;
}

interface MountedFeaturesScreen {
  root: HTMLElement;
  update(features: ChipFeatures): void;
}

const REFINE_FEATURE: FeatureDescription = {
  label: "Refine prompt",
  sublabel: "Improve writing in text fields",
  iconName: "wand",
};

const SWITCHABLE_FEATURES: SwitchableFeature[] = [
  { id: "grammar", label: "Fix grammar", sublabel: "Spelling and punctuation only", iconName: "grammar" },
  { id: "shorten", label: "Shorten", sublabel: "Cut it down, keep the meaning", iconName: "shorten" },
  { id: "translate", label: "Translate", sublabel: "Vietnamese and English", iconName: "globe" },
  { id: "tone", label: "Change tone", sublabel: "Professional, friendly or direct", iconName: "tone" },
];

const mountedScreens = new WeakMap<Dispatch, MountedFeaturesScreen>();

function featureRow(feature: FeatureDescription, control: HTMLElement): HTMLElement {
  return el("div", { class: "pz-feature-row" }, [
    el("span", { class: "pz-feature-row__icon", "aria-hidden": "true" }, [iconEl(feature.iconName, 16)]),
    el("span", { class: "pz-feature-row__text" }, [
      el("span", { class: "pz-feature-row__label" }, [feature.label]),
      el("span", { class: "pz-feature-row__sublabel" }, [feature.sublabel]),
    ]),
    control,
  ]);
}

function featureSwitch(dispatch: Dispatch, feature: SwitchableFeature): HTMLButtonElement {
  return toggle({
    id: `pz-feature-${feature.id}`,
    checked: dispatch.getState().features[feature.id],
    label: feature.label,
    onChange: async (checked) => {
      await dispatch.updateState((state) => ({ ...state, features: { ...state.features, [feature.id]: checked } }));
      dispatch.announce(`${feature.label} ${checked ? "shown" : "hidden"} in the chip menu`);
    },
  });
}

function mountFeaturesScreen(dispatch: Dispatch): MountedFeaturesScreen {
  const switches = SWITCHABLE_FEATURES.map((feature) => ({ feature, control: featureSwitch(dispatch, feature) }));
  const alwaysOn = el("span", { class: "pz-feature-row__always-on" }, ["Always on"]);

  const root = screenShell(
    headerSub({ title: "Features" }),
    [
      el("div", { class: "pz-feature-card" }, [featureRow(REFINE_FEATURE, alwaysOn)]),
      el(
        "div",
        { class: "pz-feature-card" },
        switches.map(({ feature, control }) => featureRow(feature, control)),
      ),
      footerNote("Hidden features leave the chip menu on every site."),
    ],
    "features",
  );

  function update(features: ChipFeatures): void {
    for (const { feature, control } of switches) {
      control.setAttribute("aria-checked", String(features[feature.id]));
    }
  }

  return { root, update };
}

export function renderSuggestionsScreen(dispatch: Dispatch): HTMLElement {
  let mounted = mountedScreens.get(dispatch);
  if (mounted === undefined) {
    mounted = mountFeaturesScreen(dispatch);
    mountedScreens.set(dispatch, mounted);
  }
  mounted.update(dispatch.getState().features);
  return mounted.root;
}
