import { refineWithNano } from "./nano";
import { translateInto } from "./translator";
import type { SupportedLanguage, TranslateIntoOutcome } from "./translator";
import type { ActionId, RefineResult } from "./action-types";

export interface ActionRouterDependencies {
  refineWithNano: typeof refineWithNano;
  translateInto: typeof translateInto;
}

const defaultDependencies: ActionRouterDependencies = {
  refineWithNano,
  translateInto,
};

const TRANSLATION_TARGETS: Partial<Record<ActionId, SupportedLanguage>> = { vi: "vi", en: "en" };

function translationResult(outcome: TranslateIntoOutcome): RefineResult {
  switch (outcome.kind) {
    case "translated":
      return outcome.text.trim().length > 0 ? { decision: "refine", refinedText: outcome.text } : { decision: "error" };
    case "already-in-target":
      return { decision: "keep" };
    default:
      return { decision: "error" };
  }
}

export function performAction(
  dependencies: ActionRouterDependencies = defaultDependencies,
): (action: ActionId, text: string) => Promise<RefineResult> {
  return async (action, text) => {
    const target = TRANSLATION_TARGETS[action];
    if (target === undefined) {
      return dependencies.refineWithNano(action, text);
    }
    return translationResult(await dependencies.translateInto(text, target));
  };
}

export const performActionWithRealProviders = performAction();
