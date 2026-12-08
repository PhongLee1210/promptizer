import { MatchPattern } from "wxt/utils/match-patterns";

const ALL_URLS = "<all_urls>";
const SUPPORTED_SCHEMES = new Set(["*", "http", "https"]);
const SCHEME_SEPARATOR = "://";

const compiledPatterns = new Map<string, MatchPattern | null>();

function splitHostAndPath(rest: string): { host: string; path: string } {
  const slashIndex = rest.indexOf("/");
  return slashIndex === -1
    ? { host: rest, path: "/*" }
    : { host: rest.slice(0, slashIndex), path: rest.slice(slashIndex) };
}

export function normalizeUrlPattern(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed === ALL_URLS) {
    return ALL_URLS;
  }
  const separatorIndex = trimmed.indexOf(SCHEME_SEPARATOR);
  const scheme = separatorIndex === -1 ? "*" : trimmed.slice(0, separatorIndex);
  const rest = separatorIndex === -1 ? trimmed : trimmed.slice(separatorIndex + SCHEME_SEPARATOR.length);
  if (!SUPPORTED_SCHEMES.has(scheme)) {
    return null;
  }
  const { host, path } = splitHostAndPath(rest);
  if (host.length === 0 || host.includes(":")) {
    return null;
  }
  return `${scheme}${SCHEME_SEPARATOR}${host}${path === "/" ? "/*" : path}`;
}

function compilePattern(raw: string): MatchPattern | null {
  const normalized = normalizeUrlPattern(raw);
  if (normalized === null) {
    return null;
  }
  try {
    return new MatchPattern(normalized);
  } catch {
    return null;
  }
}

function compiledPatternFor(raw: string): MatchPattern | null {
  if (!compiledPatterns.has(raw)) {
    const compiled = compilePattern(raw);
    if (compiled === null) {
      console.warn(`[promptizer] ignoring unsupported URL pattern: ${raw}`);
    }
    compiledPatterns.set(raw, compiled);
  }
  return compiledPatterns.get(raw) ?? null;
}

function parseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

export function urlMatchesPattern(url: string, pattern: string): boolean {
  const parsed = parseUrl(url);
  if (parsed === null) {
    return false;
  }
  return compiledPatternFor(pattern)?.includes(parsed) ?? false;
}

export function urlMatchesAnyPattern(url: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => urlMatchesPattern(url, pattern));
}
