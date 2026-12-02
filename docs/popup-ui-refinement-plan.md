# Popup UI refinement plan

Goal: one coherent content column and one row rhythm across every popup screen, with no
layout bugs, using CSS-only changes to `apps/chrome-extension/src/styles/popup.css`.
No markup, aria-label, or text changes — the E2E suite selects by role/name and text, so
behavior stays intact.

Audit method: the built extension was rendered in Puppeteer at the real popup size
(440 × 600) with a seeded rich state, and the geometry of every row, card, banner and
field was measured. Numbers below come from that run.

## Findings (before)

1. **Account form fields are broken.** `.pz-field` has no CSS rule, so `Email`/`Password`
   labels render inline beside their inputs (label-to-input gap measured **-25px**,
   field box height 34px — a single line). The providers screen styles the same
   label-over-input pattern correctly via `.pz-provider-panel`.
2. **Three content widths on the main screen.** `.pz-main-region` and `.pz-region-card`
   are fixed at `--pz-size-region-card` (240px), while `.pz-banner` and
   `.pz-footer-note` stretch to the full 344px column. Stacked elements produce ragged
   left/right edges, and the model card changes width depending on state
   (`pz-card` = 344px, `pz-region-card` = 240px).
3. **Mixed row heights across screens.** Setting rows with sublabels 48px, single
   setting rows 45px, platform rows 45px, provider rows 48px, nav rows 40px, timeout
   row 40px. Cause: rows declare `min-height` 40 or 48, but the 44px `.pz-toggle`
   inflates 40px rows to 45 while the 34px `.pz-select` leaves the timeout row at 40.
4. **Dangling dividers.** Every `.pz-setting-row`, `.pz-platform-row`,
   `.pz-provider-row` and `.pz-nav-row` keeps its bottom border, including the last row
   in a list — a stray line sits between the list and the next section heading or
   footer note.
5. **Uneven spacing on Models & keys.** `.pz-model-slot` uses `margin-bottom: 8px`, so
   slot→slot is 8px but last-slot→next section is 20px (margin + the body's 12px gap).
6. **Model card slot rows can overflow.** `.pz-model-card__row` gives the status
   caption no `min-width: 0`/ellipsis and no alignment; long statuses ("Not available
   on this computer") squeeze and wrap mid-row.
7. **Focus treatment differs by control.** Buttons and toggles get the shared 2px
   focus ring; `.pz-input` and `.pz-select` only recolor their border.

## Steps

Each step is one CSS edit, independently verifiable by re-running the measurement
script and screenshots.

### Step 1 — Fix the account form fields

Add a `.pz-field` rule: label stacked above the input with `--pz-space-2` (8px) gap,
matching the providers panel's label-to-input spacing.

- File: `popup.css` (new rule near `.pz-account-form`)
- Accept: account screen label→input gap measures 8px; field box height = label + input.

### Step 2 — One content column on the main screen

Drop the fixed 240px width. `.pz-main-region` and `.pz-region-card` become
`align-self: stretch` (the parent `.pz-main-content` centers its children, so stretch
is explicit), width auto. Every stacked element on the main screen — site toggle row,
model card, setup card, banner, footer note — then shares the full 344px column.

- File: `popup.css` (`.pz-main-region`, `.pz-region-card`)
- Accept: all main-screen children measure the same width (344px) and left edge (80px).

### Step 3 — Uniform row rhythm

All list rows get the same `min-height: var(--pz-size-row-small)` (48px):
`.pz-setting-row` (including `--single`), `.pz-nav-row`, `.pz-platform-row`,
`.pz-provider-row`. The 44px toggle then fits inside rows instead of inflating them.
The dashed "Add a backup model" slot button also grows to 48px for tap comfort.

- File: `popup.css`
- Accept: platform, provider, setting and nav rows all measure 48px tall.

### Step 4 — Drop the divider after the last row

`:last-child` in a `.pz-list` (and the platform/provider lists) loses its bottom
border. Dividers separate rows; they no longer leak past the list's end.

- File: `popup.css`
- Accept: no bottom border on the last row of each list; borders between rows remain.

### Step 5 — Even spacing in Model order

Replace `.pz-model-slot { margin-bottom: 8px }` with
`.pz-model-slot:not(:last-child) { margin-bottom: 8px }`. Cards stay grouped at 8px;
the last card meets the next section at the body's normal 12px.

- File: `popup.css`
- Accept: last slot → next element gap measures 12px, slot → slot 8px.

### Step 6 — Align the model card slot rows

`.pz-model-card__row` becomes a `space-between` row: status dot + name (flex 1,
`min-width: 0`, ellipsis) on the left, status caption right-aligned and non-shrinking.
Long statuses wrap within their own right-aligned box instead of squeezing the name.

- File: `popup.css`
- Accept: name and caption never overlap; caption text is right-aligned.

### Step 7 — One focus treatment

`.pz-input:focus-visible` and `.pz-select:focus-visible` get the same
`0 0 0 2px var(--pz-color-border-focus-default)` ring that `.pz-control` uses, in
addition to the border recolor.

- File: `popup.css`
- Accept: tabbing through the providers and account screens shows one ring style.

## Results (after)

All steps landed as CSS-only changes in `popup.css`. Re-measured under the same
protocol (seeded rich state, active fixture tab, 440 × 600):

| Check | Before | After |
| --- | --- | --- |
| Account label → input gap | -25px (label inline beside input) | 8px, field height 58px |
| Main screen column widths | 240px region vs 344px banner/footer | all 344px at x=80 (active and backup views) |
| Row heights (platform / provider / setting / nav) | 45 / 48 / 45 / 40px | 48px everywhere |
| Divider after last list row | present | removed (bb=0 on last rows, kept between rows) |
| Model order spacing | 8px between slots, 20px after the last | 8px between slots, 12px after the last |
| Model card slot rows | unaligned, caption squeezes the name | 20px uniform, name ellipsizes, caption right-aligned |

The account-screen layout was verified with the E2E account flow; everything else is
covered by `make verify` (selectors there are aria/name based, unaffected by CSS).

## Verification

1. Rebuild: `pnpm -C apps/chrome-extension build`
2. Measurement + screenshot pass (Puppeteer, seeded rich state, 440 × 600):
   every acceptance number above holds; screenshots of all 7 screens for eyeballing.
3. `make verify` — typecheck, prettier, build, unit + E2E (selectors are aria/name
   based, so CSS-only changes must not affect them).

Non-goals: no markup restructure, no new components, no token changes, no color or
motion changes, nothing outside `apps/chrome-extension/src/styles/popup.css`.
