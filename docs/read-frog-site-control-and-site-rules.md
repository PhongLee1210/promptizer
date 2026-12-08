# Read Frog: Site Control & Site Rules

Research notes on how the vendored [read-frog](./read-frog/) codebase (v1.x) implements
per-site enablement (`site control`) and per-site translation tuning (`site rules`). Source of
truth: `src/utils/site-control.ts`, `src/utils/url-pattern.ts`, `src/utils/site-rules/**`,
`src/entrypoints/background/site-rules-update.ts`.

These are two different systems that share one URL matcher:

|                       | Site control                          | Site rules                                        |
| --------------------- | ------------------------------------- | ------------------------------------------------- |
| Purpose              | Is the extension on here at all?      | How page translation walks this site              |
| Lived in             | `config.siteControl`                  | `config.siteRules` + bundled/remote `rules.json`  |
| Shape                | One mode + two pattern lists          | A list of rules with selectors, tags, CSS         |
| Checked by           | The content loader, before anything   | The translation walker, per element               |

## The one URL pattern engine

`src/utils/url-pattern.ts` — every website list in the product (site control, auto-translate
lists, floating button and toolbar opt-outs, site rules, glossary, iframe injection) resolves
through `urlMatchesPattern(url, pattern)`. There used to be a second hostname-only matcher; it
was removed so two visually identical lists can never match differently.

### Pattern normalization

`normalizeUrlPattern(raw)` turns shorthands into a standard browser match pattern
(`scheme://host/path`), returning `null` for anything unsupported:

| Input                | Normalized                       | Notes                                  |
| -------------------- | -------------------------------- | -------------------------------------- |
| `github.com`         | `*://github.com/*`               | bare host, any path                    |
| `*.example.com`      | `*://example.com/*` style        | apex + subdomains                      |
| `www.amazon.*`       | kept, regex-compiled             | TLD wildcard                           |
| `github.com/settings`| path kept verbatim               |                                        |
| `https://example.com`| scheme kept, path `/*`           |                                        |
| `[::1]`              | exact host                       | IPv6 literal, brackets kept            |
| `<all_urls>`         | kept as is                       | special-cased, see below               |

Rejected: non-http(s) schemes, hosts with ports (except bracketed IPv6), empty input. Callers
drop `null` patterns with a warning instead of failing hard.

### Three compiled matchers

`getCompiledPattern` caches one compiled matcher per raw pattern (module-level `Map`):

- **`AllUrlsPattern`** — `<all_urls>`, taken literally. `MatchPattern`'s own version stops at
  http(s)/file/ftp/urn/ws, but page translation injects into every frame of a tab, including
  `data:` / `blob:` / `about:` frames. A rule meant for every document must reach those.
- **`MatchPattern`** (from `@webext-core/match-patterns`) — the common case: single leading
  `*.` wildcard or plain host.
- **`WildcardHostPattern`** — hosts `MatchPattern` cannot express: any wildcard beyond a
  single leading `*.` (`www.amazon.*`, `javdb*.com`) and IPv6 literals. Compiles host and path
  to regexes; a leading `*.` becomes `(?:[^.]+\.)*` so the apex is included; query strings are
  ignored.

### Pattern widening rules

- `sitePatternForHost(hostname)` — the pattern to store when the **extension** picked the site
  on the user's behalf (the popup's "always/never translate this site" toggles hand over a
  hostname). A bare host becomes `*.host`, whose leading `*.` matches zero or more labels and
  therefore covers the apex too. Anything already carrying a path, wildcard or colon is
  returned as-is.
- This is **not** applied to a pattern someone typed: `example.com` is valid syntax meaning
  that exact host, and silently widening it would rewrite user input.
- `getUserSitePatternError(input)` validates typed input for the options-page lists: rejects
  empty, "glued" wildcards (`*example.com` would match `notexample.com` — only whole-label
  wildcards are allowed) and unsupported patterns. The site-rules JSON editor deliberately does
  not apply this check: the built-in rules use glued wildcards on purpose.

## Site control

`src/utils/site-control.ts` — the on/off switch.

```ts
interface SiteControlConfig {
  mode: "blacklist" | "whitelist"
  blacklistPatterns: string[]
  whitelistPatterns: string[]
}
```

- **Blacklist mode** (default behaviour): the extension runs everywhere unless a pattern
  matches the URL.
- **Whitelist mode**: the extension runs only on matching pages.
- A null config counts as enabled.

### Where it is checked

1. `entrypoints/loader.content.ts` (injected into every page) calls
   `selectPartsToRun()` → `isFrameSiteEnabled(...)` against the *stored, unparsed* config. If
   the site is off, the shared runtime (React et al.) is never even imported.
2. Each loaded part checks again: `runSideContent` calls `isSiteEnabled(window.location.href,
   config)` before creating its shadow-root UI.

The early checks read raw stored config and only spare the page the runtime import; each part
parses the config and checks again, so anything unexpected lets the import go ahead.

### Frames

`isFrameSiteEnabled(frameUrl, pageUrl, config)` — the **page** decides:

- If the page is disabled, every frame in it is too.
- In blacklist mode, a frame from a listed site stays off on any page (a disabled video site's
  player embedded elsewhere).
- In whitelist mode, frames from non-listed sites still run on a listed page: a whitelist
  lists the pages people read, not the sites their frames come from (edX course page lists
  `learning.edx.org` while videos play in a frame from `courses.edx.org`).

`about:blank` / `about:srcdoc` frames have no URL of their own to match. Programmatic iframe
injection (background) writes the resolved owner-page URL into
`window.__READ_FROG_SITE_CONTROL_URL__` first; `getEffectiveSiteControlUrl(url)` prefers it
over `window.location.href`.

## Site rules

`src/utils/site-rules/` — per-site tuning of the page-translation walk. Rules do **not** turn
the extension on or off; they change what the walker does once it runs.

### What a rule contains

`src/types/config/site-rules.ts` + `src/utils/site-rules/built-in/rules.json`:

```jsonc
{
  "id": "readfrog-preserve-text-defaults",
  "description": "…",
  "matches": "*",                          // or ["pattern", "…"]
  "excludeMatches": ["…"],                 // optional
  "contentTypes": ["text/plain"],          // optional MIME gate
  "excludeSelectors": ["nav", "footer"],
  "includeSelectors": ["#main p"],
  "forceBlockNodeSelectors": ["div.card"],
  "preserveTextSelectors": ["span.katex"],
  "atomSelectors": ["mjx-container"],
  "walkHiddenSelectors": ["details > *"],
  "dontWalkTags.add": ["PRE"],
  "dontWalkTags.remove": ["PRE"],
  "minCharacters": 2,
  "minWords": 1,
  "injectIntoIframes": true,
  "injectedCss": "…site-specific fixes…"
}
```

Every selector field has `.add` / `.remove` delta variants for patching the built-in lists.
Bundled examples: preserve math/code as source text (`span.katex`, `.MathJax`, `kbd` …), walk
the single generated `<pre>` of a plain-text document (gated on `contentTypes`), per-site
include/exclude and CSS fixes for specific readers.

### Resolution: merge, not first match

`resolveSiteRule(url, builtInRules, userRules, disabledBuiltInRuleIds, contentType?)` in
`src/utils/site-rules/resolve.ts`:

- Candidates: enabled built-in rules in array order, then user rules in array order.
- A rule claims the URL when any `matches` pattern hits **and** no `excludeMatches` does; a
  rule with `contentTypes` only matches documents of that MIME type (background callers
  resolving a bare URL have no document, so those rules never match there).
- Merge semantics:
  - Selector arrays: unioned across matching rules, each entry validated
    (`document.createDocumentFragment().querySelector` probe, cached) and deduped, then
    **joined into one comma-separated string** so hot-path consumers make a single
    `element.matches()` / `closest()` call.
  - Tag-set families (`dontWalkTags`, `forceBlockTags`, …): seeded from the shipped default
    `Set`, `.add`/`.remove` deltas applied in rule order — for one tag, the last rule naming
    it decides. User rules come after built-in ones, so either can override.
  - `injectedCss`: concatenated (later rules append; disabling the built-in rule is the way to
    replace its CSS entirely).
  - Remaining scalars (`minCharacters`, `minWords`, `injectIntoIframes`, …): last-wins.
- `PROTECTED_DONT_WALK_TAGS` (HEAD, TITLE, META, SCRIPT, NOSCRIPT, STYLE, LINK) cannot be
  removed — un-blocking them would inject script/style text into translations.
- Returns `EMPTY_RESOLVED_SITE_RULE` when nothing matches; untouched families stay `null` so
  hot-path consumers keep using the shipped constant `Set` unchanged.

### Caching

`src/utils/site-rules/effective.ts` — the resolved rule is memoized on the **config object
identity** (`WeakMap<Config, …>`). Within one walk/translation batch the same config object is
threaded everywhere, so per-element filters get an O(1) lookup. A fresh config fetch, an SPA
navigation (new URL) or a remote rules update (new built-in array) misses the cache and
re-resolves naturally. All content-script lookups go through `getDocumentSiteRule(config)`,
which resolves with `window.location.href` + `document.contentType`, so every caller shares
one memo entry.

## Remote rule push

The built-in rules reach installed extensions between releases.

```
merge to main changes src/utils/site-rules/built-in/rules.json
  → .github/workflows/publish-site-rules.yml publishes a signed document
  → https://rules.readfrog.app/v1/site-rules.json        (format number in URL)
  → background alarm checks every 6 h                     (background/site-rules-update.ts)
  → verify Ed25519-style signature against pinned public keys
  → only accept revision > stored (a stale CDN copy never rolls back)
  → per-rule minExtensionVersion gate (older builds keep their bundled rule or skip)
  → CSS safety scan (no url()/src()/image()/image-set()/@import, no hex-escape tricks)
  → storage.local ("remoteSiteRules") → every context watches it
  → open pages re-resolve on their next translation
```

Details worth copying:

- **Document shape** (`remote/document.ts`): `{ format, revision, extensionVersion, rules[] }`.
  `revision` is the commit time in Unix seconds and only orders documents against each other.
  `extensionVersion` is the package version at publish time: a build newer than the document
  bundles equal-or-newer rules, so it keeps its own.
- **Format number in the URL** (`/v1/…`) so an incompatible layout can later be published
  next to this one while older builds keep reading theirs.
- **Strict schema for remote rules, lenient for bundled ones.** A field this build does not
  know may be what keeps the rule in scope (`readfrog-plain-text-document` matches
  `<all_urls>` and relies on `contentTypes`; with that field stripped it would walk PRE on
  every page). A rule that fails strict parse gives way to the bundled rule with the same id,
  in its place, or is skipped.
- **`minExtensionVersion`** covers what a field cannot show: a rule that needs code from the
  same change (a selector that only works with a walker fix). Older versions keep their
  bundled copy, or skip a new one.
- **CSS safety** (`isRemoteCssAllowed`): the signature keeps strangers from publishing rules;
  the CSS scan keeps even a *leaked key* from turning rule CSS into a beacon or an attribute
  reader (`input[value^="a"]` with a background URL). CSS is read the way a browser reads the
  joined stylesheet: newlines normalized, escapes decoded, an escape may not take the joining
  newline.
- **Failure is conservative**: every failure keeps the current rules; a response over 2 MB or
  5000 rules is rejected; the fetch uses `cache: "no-cache"` so an unchanged check costs a
  304.
- **Disabled in dev** (`REMOTE_SITE_RULES_ENABLED = !import.meta.env.DEV`): the rules.json
  being edited must be what runs in development.
- Every extension context (background, each frame, options page) keeps its own copy and
  follows storage (`active.ts`), so an update reaches open pages on their next translation.

## File map

| Concern                        | File                                                        |
| ------------------------------ | ----------------------------------------------------------- |
| Pattern engine                 | `src/utils/url-pattern.ts`                                  |
| Site-control decision          | `src/utils/site-control.ts`                                 |
| Rule schema                    | `src/types/config/site-rules.ts`                            |
| Rule merge/resolution          | `src/utils/site-rules/resolve.ts`                           |
| Memoized effective rule        | `src/utils/site-rules/effective.ts`                         |
| Bundled rules                  | `src/utils/site-rules/built-in/rules.json`                  |
| Active-rules store             | `src/utils/site-rules/active.ts`                            |
| Remote document, CSS safety    | `src/utils/site-rules/remote/document.ts`                   |
| Signature verification         | `src/utils/site-rules/remote/signature.ts`, `public-keys.json` |
| Stored remote rules            | `src/utils/site-rules/remote/storage.ts`                    |
| 6-hour updater                 | `src/entrypoints/background/site-rules-update.ts`           |
| Early site-control check       | `src/utils/content-runtime/loader.ts`, `src/entrypoints/loader.content.ts` |
