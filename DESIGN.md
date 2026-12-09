# Promptizer — Design System

> Intelligent Precision: minimal by design, powerful by function.

**Status:** v1.1 — the web dashboard section (§5.4) describes the implemented graphite v2 (60px rail, three-layer depth); the extension surfaces remain the v1.0 proposal pending rollout.

## 1. Brand identity

Promptizer is a local-first AI prompt refinement assistant. Its interface should communicate clarity, precision, trust and approachable intelligence. Adopt Audi-inspired visual restraint, structured alignment and purposeful contrast; do not reproduce Audi branding, typography, red accents or automotive visual motifs.

- Preserve the original blue speech-bubble P logo. The dominant opaque pixel color in the supplied 128 × 128 PNG is `#3B7DFA`.
- Use the original mark without stretching, recoloring, decorative effects or substituting a generic AI icon.
- Use neutral surfaces and a single blue brand accent. Reserve other hues for semantic feedback.
- Prioritize the user's prompt over the assistant's interface. Never make a secondary action visually compete with the primary action.
- Prefer concise, literal microcopy: “Refine prompt”, “Apply”, “Copy”, “Undo”, “Try again”. Avoid marketing language in utility surfaces.

## 2. Design foundations

### Color tokens

| Token            | Light     | Dark      | Purpose                     |
| ---------------- | --------- | --------- | --------------------------- |
| `brand`          | `#3B7DFA` | `#3B7DFA` | Logo and brand recognition  |
| `primary`        | `#2563EB` | `#3B7DFA` | Primary action              |
| `primary-hover`  | `#1D4ED8` | `#60A5FA` | Hover                       |
| `on-primary`     | `#FFFFFF` | `#0F1117` | Primary action text         |
| `background`     | `#F5F7FA` | `#0F1117` | Page canvas                 |
| `surface`        | `#FFFFFF` | `#181C25` | Panel                       |
| `surface-muted`  | `#F1F5F9` | `#202633` | Secondary surface           |
| `text`           | `#111827` | `#F1F5F9` | Main text                   |
| `text-muted`     | `#64748B` | `#94A3B8` | Supporting text             |
| `border`         | `#E2E8F0` | `#2D3442` | Decorative separators       |
| `control-border` | `#64748B` | `#64748B` | Required control boundaries |
| `selected`       | `#EFF6FF` | `#1E3153` | Selected background         |
| `focus`          | `#2563EB` | `#93C5FD` | Focus outline               |
| `success`        | `#15803D` | `#4ADE80` | Success                     |
| `warning`        | `#B45309` | `#FBBF24` | Warning                     |
| `error`          | `#DC2626` | `#F87171` | Error                       |

Use approximately 80% neutral surfaces, 15% contrast and 5% accent as a heuristic, not a quota. Do not use the signature blue as white-text button fill without verifying contrast. Decorative borders need not serve as the sole visible control boundary. Validate every actual foreground/background pairing, including selected, disabled, hover and error states.

### Typography

Use the system font stack for injected UI; optionally bundle Geist or Inter for popup and dashboard. Do not fetch remote fonts from the injected widget.

| Role                     | Size / line height | Weight  |
| ------------------------ | ------------------ | ------- |
| Display (dashboard only) | 32 / 40px          | 600     |
| Page heading             | 24 / 32px          | 600     |
| Section heading          | 20 / 28px          | 600     |
| Component heading        | 16 / 24px          | 500–600 |
| Body / control           | 14 / 20px          | 400–500 |
| Caption                  | 12 / 16px          | 400     |

Use sentence case, left alignment, tabular numerals for metrics and readable line lengths. Do not truncate essential instructions or refined prompts; wrap long content.

### Spacing, geometry and elevation

- Spacing scale: 4, 8, 12, 16, 24, 32, 48px. Use 8px between related controls, 12–16px panel padding and 24px between sections.
- Controls: 36–40px high by default; radius 8px. Panels: radius 12px. Reserve full rounding for chips, switches and status indicators.
- Icons: consistent 16–20px outline icons, approximately 1.5–2px stroke. Use existing icon utilities or a consistent bundled library.
- Borders: 1px. Elevation: flat by default; restrained shadow only for floating surfaces (e.g. `0 8px 24px rgb(15 23 42 / 0.12)`).
- Align labels, fields, icons and actions on shared edges. Avoid nested cards, arbitrary gaps and excessive visual density.

## 3. Theme implementation

Use shared semantic tokens across the extension chip, popover, popup and dashboard. Support System, Light and Dark. Explicit user preference overrides the system preference; System follows `prefers-color-scheme`. Avoid flashes of the wrong theme on initialization. For injected components, apply tokens inside the Shadow DOM or on its host, not the host website's document root. The same token values should feed all surfaces through the existing build pipeline.

```css
/* Scope this selector to the actual Promptizer application root or shadow host. */
.promptizer-root,
:host {
  --brand: #3b7dfa;
  --primary: #2563eb;
  --primary-hover: #1d4ed8;
  --on-primary: #fff;
  --background: #f5f7fa;
  --surface: #fff;
  --surface-muted: #f1f5f9;
  --text: #111827;
  --text-muted: #64748b;
  --border: #e2e8f0;
  --control-border: #64748b;
  --selected: #eff6ff;
  --focus: #2563eb;
  --success: #15803d;
  --warning: #b45309;
  --error: #dc2626;
  --radius-control: 8px;
  --radius-panel: 12px;
  --radius-chip: 9999px;
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 12px;
  --space-lg: 16px;
  --space-xl: 24px;
  --motion-fast: 120ms;
  --motion-normal: 180ms;
}
.promptizer-root[data-theme="dark"],
:host([data-theme="dark"]) {
  --primary: #3b7dfa;
  --primary-hover: #60a5fa;
  --on-primary: #0f1117;
  --background: #0f1117;
  --surface: #181c25;
  --surface-muted: #202633;
  --text: #f1f5f9;
  --text-muted: #94a3b8;
  --border: #2d3442;
  --control-border: #64748b;
  --selected: #1e3153;
  --focus: #93c5fd;
  --success: #4ade80;
  --warning: #fbbf24;
  --error: #f87171;
}
```

Resolve System to a concrete light/dark attribute in the existing theme controller. This snippet is a proposed token contract, not a drop-in replacement for uninspected source code.

## 4. Component standards

| Component        | Specification                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------- |
| Primary button   | Solid primary fill; one dominant action per task region; explicit verb                         |
| Secondary button | Neutral or outline; lower emphasis than primary                                                |
| Icon button      | Accessible name, tooltip where helpful, visible focus; minimum 24px target                     |
| Text field       | Visible label, 36–40px minimum height, 8–12px horizontal padding, clear focus and error states |
| Textarea         | Wrap content, preserve line breaks, allow readable editing, avoid fixed-height clipping        |
| Switch           | Use only for immediate binary settings; label and current state                                |
| Select/radio     | Use for mutually exclusive options; show selection with shape/icon and color                   |
| Status           | Text or icon plus semantic color; never color alone                                            |
| Popover          | Anchored, collision-aware, keyboard dismissible, bounded to viewport                           |

All interactive components require default, hover, focus-visible, active and disabled states where applicable. Loading controls retain their dimensions. Error messages explain the problem and provide a recovery action when available. Placeholder text is not a label. Use native semantic elements whenever possible.

## 5. Surface specifications

### 5.1 In-page chip (highest priority)

- Idle: compact original brand mark, with at least 24 × 24px effective target and no obstruction of host editor controls.
- Expanded: icon plus concise action label such as “Refine”; expand only when relevant or explicitly requested.
- Separate trigger and result panel. Do not embed an interactive dialog inside a button.
- Anchor near the editor without changing host-page layout. Avoid covering send, attachment or other native actions.
- Preserve native editing, focus, selection, IME composition, scrolling and keyboard behavior.

### 5.2 Result popover

Target width 340px; preferred range 320–360px; clamp to available viewport with at least 8px margin. Allow vertical scrolling inside the content region when needed. Flip above/below and reposition on scroll, resize and editor movement.

Layout order: brand/header and close → state or result label → prompt content → truthful on-device model status metadata → actions. Use a neutral result surface, secondary Copy and primary Apply. Provide Cancel during cancellable processing and Undo after applying where supported. Long prompts must remain readable and copyable. Escape closes the current interaction layer; outside click dismisses where appropriate. Restore focus predictably without swallowing host shortcuts.

### 5.3 Browser extension popup

Target 340px width (320–380px preferred). Keep common settings above the fold where practical; allow scrolling rather than clipping at small heights.

1. Header: original logo, product name and settings affordance if useful.
2. Extension enable/disable control and actual status.
3. Gemini Nano on-device status: show availability and download progress honestly. There is no provider selection; Gemini Nano is the only model.
4. Appearance: System, Light, Dark.
5. Dashboard access and advanced settings entry.

Use aligned full-width rows, section separators and a single consistent control height. Do not duplicate dashboard configuration.

### 5.4 Web dashboard

Implemented as the graphite v2 dashboard (`apps/web`). Dark-first with a light counterpart; the token source of truth is `apps/web/src/styles/presets/promptizer.css` (shadcn token names, oklch values), and the original design plan lives at `docs/promptizer-ui-improve/PLAN.md`.

Workspace first: a 60px icon-only floating rail (40px nav targets, tooltips, a 3×20px brand edge bar on the active item, expandable to labels on demand via the trigger), full-width content by default, a 32px control scale, and a compact type scale (H1 26, section 15, card title 14, body 13.5, control 12.5, meta 12, chip 11 — Inter). Radii: controls 8, nav 10, cards 14, panels 16, chips pill.

Depth is structural, never decorative, and uses exactly three layers:

```
┌──────────────────────────────────────────────┐
│ L0 SUNKEN WELL   inset shadow                │  search, textareas, prompt preview
│  ┌────────────────────────────────────────┐  │
│  │ L1 RAISED  top highlight + soft drop   │  │  cards, panels, the rail
│  │   ┌──────┐                             │  │
│  │   │ L2   │ LIFTED TILE  bevel face     │  │  icon tiles, primary buttons
│  │   └──────┘                             │  │
│  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────┘  pressed = one layer down
```

- Blue means active, selected or primary only. Brand `#3B7DFA` for rings/edges/selection; `#2563EB` gradient for filled primary buttons (white text, 5.2:1).
- The prompts list is an auto-fill card grid (min 250px columns) of L1 cards: 30px category icon tile, one-line title, two-line clamped excerpt, 11px chips (model chip brand-tinted), relative updated time. Hover lifts the card one step.
- The prompt detail page splits a sunken preview well (L0) from a meta panel, with one inline action row: updated meta on the left, 32px icon buttons (Copy with a 1.4s check confirmation, Edit, Delete) on the right.
- Forms (new/edit prompt, packs, password) sit in max-width 680px panels with sunken fields and a single primary Save, disabled until valid.
- Packs render as the collections view: 52px folder tiles with counts in an auto-fill grid.
- Icon-only controls always carry an aria-label plus tooltip; focus is a visible brand ring; motion is 120ms press, 150ms hover, all off under `prefers-reduced-motion`.
- Intentional deviations from §2 foundations: web dashboard controls are 32px (not 36–40px) and panel radius is 16px (not 12px) — the compact scale is the point of v2; extension surfaces keep the v1 geometry.

## 6. Interaction state contract

| State                  | UI behavior                                                |
| ---------------------- | ---------------------------------------------------------- |
| Idle / empty           | Minimal chip; do not offer invalid actions                 |
| Ready                  | Available refine action with clear affordance              |
| Processing             | Stable layout, progress indicator, Cancel if supported     |
| Result                 | Readable preview; Apply and Copy; no automatic replacement |
| No change              | Explain that no refinement is needed                       |
| Applied                | Confirmation and Undo when available                       |
| Error                  | Concise explanation and Retry when appropriate             |
| Disabled / unavailable | Explain availability without misleading active controls    |

Keep state transitions centralized rather than independently deriving conflicting states in the chip and panel. Cancel or ignore stale results after the draft changes or the editor disappears. Applying text requires explicit user action; preserve the original text for Undo where supported. No automatic submission. Keep focus management appropriate to modal versus nonmodal behavior; do not trap focus in a nonmodal popover.

## 7. Accessibility and motion

Target WCAG 2.2 AA ([standard](https://www.w3.org/TR/WCAG22/)). Normal text contrast ≥ 4.5:1; large text ≥ 3:1; required non-text control indicators ≥ 3:1. Aim for 24 × 24px minimum targets subject to WCAG exceptions, with larger targets where space permits. Use visible focus outlines (e.g. 2px with offset), logical tab order, accessible names, labels and programmatically exposed state. Announce meaningful asynchronous status using polite live regions; use alerts for urgent errors only. Support forced colors and zoom; do not depend on color alone.

Motion: 120ms for small feedback, 180ms for panel transitions. Prefer opacity and transforms. Honor `prefers-reduced-motion`; remove nonessential animation. No perpetual decorative motion, animated gradients or layout-shifting effects.

## 8. Frontend engineering constraints

- Preserve existing behavior, provider integration, permission boundaries and storage semantics during visual refactoring.
- Isolate injected styles with Shadow DOM; avoid global CSS resets or host DOM mutations unrelated to anchoring and explicit user actions.
- Reuse components and tokens. Do not copy reference prototype code or assets into production merely because they are visually similar.
- Use lightweight bundled icons, system fonts for content scripts, and lazy-load noncritical dashboard features where appropriate.
- Avoid unnecessary editor-wide DOM scans, repeated layout reads and unbounded observers. Clean up listeners, observers and pending requests on teardown.
- Do not add dependencies or change architecture solely for aesthetics without documenting the tradeoff.

## 9. Do / Don't

| Do                                           | Don't                                                 |
| -------------------------------------------- | ----------------------------------------------------- |
| Use signature blue selectively               | Cover every surface in brand color                    |
| Use clear hierarchy and alignment            | Introduce decorative gradients, glow or glass effects |
| Keep extension controls compact              | Import oversized marketing layouts into the popup     |
| Use restrained corners and separators        | Nest cards or make every control a pill               |
| Preview refinements and preserve user intent | Automatically replace or submit a user's prompt       |

## 10. Acceptance criteria and rollout

1. Audit existing tokens, components and screenshots; map current UI to this specification. Record intentional deviations before editing.
2. Establish shared tokens and theme resolution; verify logo usage and actual contrast pairings.
3. Refine chip and popover first, then extension popup; dashboard last. Preserve existing workflows.
4. Test in real browser extension contexts on supported hosts (e.g. ChatGPT, Claude, Gemini where supported). Use browser/extension testing skills if available. Cover light/dark host and extension combinations, keyboard, reduced motion, zoom, narrow viewport, long text, loading, failure, cancellation, stale results, apply and undo.
5. Compare before/after screenshots and functional tests. Verify no new host layout shifts, editor obstruction, console errors or regressions. Measure performance against the existing baseline instead of claiming improvement without data.

**Definition of done:** consistent brand and tokens across all surfaces; accessible controls; predictable states; no unexpected changes to user prompts; verified browser behavior; documented exceptions and remaining blockers.

## 11. Reference and decision notes

- Audi official brand/design direction: https://www.audi.com/ (inspiration, not a claim of Audi compliance).
- Accessibility: https://www.w3.org/TR/WCAG22/
- Color anchor: supplied Promptizer logo; dominant opaque RGB (59, 125, 250) verified from the PNG.
- Palette, type scale, component geometry and information architecture are proposed design decisions. Current repository code and original DESIGN.md were not available for direct inspection; feature availability, contrast in rendered UI and browser performance remain to be verified.
