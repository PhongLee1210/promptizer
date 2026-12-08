import { urlMatchesAnyPattern } from "./url-pattern";

export type SiteControlMode = "blacklist" | "whitelist";

export interface SiteControlConfig {
  readonly mode: SiteControlMode;
  readonly blacklistPatterns: readonly string[];
  readonly whitelistPatterns: readonly string[];
}

export const BUILT_IN_SITE_CONTROL: SiteControlConfig = {
  mode: "blacklist",
  blacklistPatterns: ["docs.google.com"],
  whitelistPatterns: [],
};

export function isSiteEnabled(url: string, config: SiteControlConfig = BUILT_IN_SITE_CONTROL): boolean {
  if (config.mode === "whitelist") {
    return urlMatchesAnyPattern(url, config.whitelistPatterns);
  }
  return !urlMatchesAnyPattern(url, config.blacklistPatterns);
}
