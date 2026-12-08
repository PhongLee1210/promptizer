import { urlMatchesAnyPattern } from "./url-pattern";

export interface ComposerSiteRule {
  readonly id: string;
  readonly matches: readonly string[];
  readonly excludeMatches?: readonly string[];
  readonly composerSelectors?: readonly string[];
  readonly excludeSelectors?: readonly string[];
}

export interface ResolvedComposerRule {
  readonly composerSelector: string | null;
  readonly excludeSelector: string | null;
}

export const BUILT_IN_COMPOSER_RULES: readonly ComposerSiteRule[] = [
  { id: "chatgpt-composer", matches: ["chatgpt.com", "chat.openai.com"], composerSelectors: ["#prompt-textarea"] },
  { id: "claude-composer", matches: ["claude.ai"], composerSelectors: ['div.ProseMirror[contenteditable="true"]'] },
  { id: "gemini-composer", matches: ["gemini.google.com"], composerSelectors: ["rich-textarea .ql-editor"] },
];

const EMPTY_RESOLVED_RULE: ResolvedComposerRule = { composerSelector: null, excludeSelector: null };

const selectorValidity = new Map<string, boolean>();

let memoizedUrl: string | null = null;
let memoizedRule: ResolvedComposerRule = EMPTY_RESOLVED_RULE;

function isValidSelector(selector: string): boolean {
  let valid = selectorValidity.get(selector);
  if (valid === undefined) {
    try {
      document.createDocumentFragment().querySelector(selector);
      valid = true;
    } catch {
      console.warn(`[promptizer] ignoring invalid site-rule selector: ${selector}`);
      valid = false;
    }
    selectorValidity.set(selector, valid);
  }
  return valid;
}

function ruleClaimsUrl(rule: ComposerSiteRule, url: string): boolean {
  return urlMatchesAnyPattern(url, rule.matches) && !urlMatchesAnyPattern(url, rule.excludeMatches ?? []);
}

function joinSelectors(selectorLists: readonly (readonly string[] | undefined)[]): string | null {
  const unique = new Set(selectorLists.flatMap((selectors) => selectors ?? []).filter(isValidSelector));
  return unique.size === 0 ? null : [...unique].join(", ");
}

export function resolveComposerRule(
  url: string,
  rules: readonly ComposerSiteRule[] = BUILT_IN_COMPOSER_RULES,
): ResolvedComposerRule {
  const claiming = rules.filter((rule) => ruleClaimsUrl(rule, url));
  if (claiming.length === 0) {
    return EMPTY_RESOLVED_RULE;
  }
  return {
    composerSelector: joinSelectors(claiming.map((rule) => rule.composerSelectors)),
    excludeSelector: joinSelectors(claiming.map((rule) => rule.excludeSelectors)),
  };
}

export function documentComposerRule(): ResolvedComposerRule {
  const url = window.location.href;
  if (url !== memoizedUrl) {
    memoizedUrl = url;
    memoizedRule = resolveComposerRule(url);
  }
  return memoizedRule;
}
