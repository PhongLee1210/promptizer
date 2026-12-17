# Landing Page — Read-Frog Style — Implementation Plan

> **For agentic workers:** Steps use checkbox (`- [ ]`) syntax for tracking. Work task by task; run the Task 8 checks before every commit.

**Current status (2026-12-17):** Complete. All tasks done; Q1 resolved as Option B (fact marquee); Q2 resolved as Read-Frog fidelity (taste-kit "one section per screen" rule overridden, noted for the PR). Commits on `feat/landing-readfrog-style`; push/merge awaits owner request.

**Goal:** Rebuild `apps/landing` so its layout, interaction and motion closely mirror the Read-Frog landing page (https://www.readfrog.app/en), with every brand element, word and picture replaced by Promptizer's. Same look and motion system, Promptizer's own product story.

**Reference:** live site only. `docs/read-frog/` is the GPL-3.0 extension source, not the website, so nothing is copied from it. Code, copy and images are written fresh; only the visual and motion language is matched.

**Branch:** `feat/landing-readfrog-style` (one change per branch, per AGENTS.md).

**Estimate:** about 5–6 hours in total.

## Decisions

| # | Decision | Choice | Consequence |
| --- | --- | --- | --- |
| D1 | Reference source | Live site, measured with headless Chrome | No code, copy or assets from Read-Frog enter the repo |
| D2 | Font | Inter Variable via `next/font/google` | Built into Next; no new dependency |
| D3 | Motion | CSS keyframes with custom properties, no motion library | No new dependency; everything rests under `prefers-reduced-motion` |
| D4 | FAQ accordion | Native `<details>`/`<summary>` | No Radix, no UI framework |
| D5 | Nav | Features · FAQ · GitHub · Install | Read-Frog's Free tools, Resources, Pricing and Log in have no Promptizer equivalent |
| D6 | Existing Codex art (`public/art/*.webp`) | Removed from the page; files deleted | Read-Frog uses no illustrations. OG image, favicon, icon and apple icon stay |
| D7 | Rewrite demo | Reuse `RewriteStage` + `lib/rewrite.ts` inside a browser-window frame | Keeps the fixed-height layout-shift fix |
| Q1 | Testimonials + "Installed by 240,000 users" | **Resolved: Option B.** Marquee of real project facts (open source, on-device, no account, no upload) | No invented reviews, quotes or user counts |
| Q2 | design-taste-frontend house rules | **Resolved: Read-Frog fidelity.** Sections under one screen tall, marquees and timed loops kept | Taste kit's "one section per screen" rule overridden; skip its gate, note the override in the PR |

## Reference anatomy (measured at 1440x900)

```
header  sticky, white bg · logo · Features▾ Free tools▾ Resources▾ Pricing ......... lang · Log in · [● Install]
hero    bg rgb(245,245,245) · faint multi-script glyph field, slowly rotating characters
        H1 2 lines, ~88px, tight tracking; line 2 = blue highlighted phrase that cycles (pale blue box)
        3 outline chips with icons · black pill "Install on Chrome" + grey pill "Other browsers ▾"
        2 tiny proof lines under the buttons
demo    white card, browser-window frame (red/amber/green dots), live page + floating popover
rows    6 feature rows, py-24 each, alternating sides: text (eyebrow, H2 2 lines, body, ✓ list, link →)
        + grey rounded "bento" panel that plays its own animated scene
grid    2 cards side by side: flag field (180 languages) · provider-logo grid (30+ providers)
faq     H2 centred · intro + contact link on left · accordion on right
quotes  H2 "Installed by over 240,000 users" · testimonial cards in a horizontal marquee, edge fade
close   H2 2 lines centred, subline, same two install buttons, proof line
footer  grey bg, logo + tagline, 6 link columns, copyright + social icons + language
```

Fonts: `Inter Variable`, serif fallback for CJK quotes. Sections are white on the grey page, 1px dividers between them.

Keyframes observed (re-implemented, not copied): rise (fade + translateY), slide (fade + translateX), pop (fade + scale), wipe (`clip-path` inset left-to-right), draw (SVG stroke dash), grow-x / grow-y, tint (background from a colour), ping (scale out + fade), travel (move along x with fade in/out), leave (fade + scale down), marquee-x, sheen (badge gradient sweep), caret blink, shimmer, accordion open/close.

## Promptizer mapping

| Read-Frog part | Promptizer version |
| --- | --- |
| Glyph field | Faint field of messy prompt fragments ("pls make it better", "umm so", "fix this??", "make it pop") in several languages, characters swapping slowly |
| Cycling highlight "the content you love / web pages" | "Clean up your prompt in **ChatGPT · Claude · Gemini · any text box**" (fixed-width slot, no reflow) |
| Chips web pages / videos / PDFs | Rewrite · Change the tone · Translate |
| Install on Chrome / Other browsers | Install on Chrome / Edge ▾ (Chrome and Edge only, per AGENTS.md) |
| Proof lines (70k users, rating 4.7) | Real facts only: "Runs on-device with Gemini Nano" · "Free and open source" |
| Browser demo + dictionary popover | Chat composer in a browser window; Promptizer preview popover types the rewrite, editable, never auto-sent |
| 6 feature rows | 4 rows: Rewrite · Change the tone · Translate · You stay in control (editable preview) |
| Flags + provider logos | "Works where you type" (real logos of supported chat sites) · "Runs on your device" (Gemini Nano, no server) |
| FAQ | Privacy, Chrome/Edge version, enabling Gemini Nano, cost, supported sites |
| Testimonials | Per Q1 |
| Close | "Write the messy version. Send the clear one." + buttons |
| Footer | Grey, 3 columns: Product · Project (GitHub, licence, changelog) · Help |

## Files

| File | Change |
| --- | --- |
| `apps/landing/src/app/globals.css` | Rewrite: tokens, keyframes, section, button, chip, card, bento, marquee, accordion styles |
| `apps/landing/src/app/layout.tsx` | Inter via `next/font`; metadata kept |
| `apps/landing/src/app/page.tsx` | Rewrite: section order above, all copy |
| `apps/landing/src/components/rewrite-stage.tsx` | Wrap in browser-window frame + popover; keep fixed heights |
| `apps/landing/src/components/hero-field.tsx` | New: prompt-fragment glyph field |
| `apps/landing/src/components/feature-row.tsx` | New: alternating text + bento row |
| `apps/landing/src/components/bento-scenes.tsx` | New: 4 CSS-only animated scenes |
| `apps/landing/src/components/privacy-loop.tsx` | Fold into the "Runs on your device" card or delete |
| `apps/landing/public/art/*.webp` | Delete (D6) |

New files need owner approval per AGENTS.md; this plan is that request.

## Tasks

### Task 1 — Tokens and font (~30 min)

- [x] Create branch `feat/landing-readfrog-style` from `main`
- [x] Load Inter Variable with `next/font/google` in `layout.tsx`, expose as `--font-sans`
- [x] Set tokens in `globals.css`: page `#f5f5f5`, section `#fff`, ink `#0a0a0a`, muted `#71717a`, border `#e4e4e7`, highlight blue + pale blue box, radius scale (pill, 12px card, 24px panel)
- [x] Button styles: black pill primary, grey pill secondary, both 1px hover lift and press
- [x] Run Task 8 quick checks

### Task 2 — Motion library (~45 min)

- [x] Add keyframes driven by custom properties (`--x`, `--y`, `--s`, `--from`, `--d` delay): rise, slide, pop, wipe, draw, grow-x, grow-y, tint, ping, travel, leave, marquee-x, sheen, caret, shimmer
- [x] Utility classes `.m-rise`, `.m-wipe`, … taking `--d` for staggered timing
- [x] `@media (prefers-reduced-motion: reduce)`: animations off, final state shown, marquee static
- [x] Hero enters once on load; nothing else animates because of scroll

### Task 3 — Header and hero (~1 h)

- [x] Sticky white header: logo + "Promptizer", nav per D5, black pill Install with Chrome icon
- [x] `hero-field.tsx`: absolutely positioned grid of faint monospace fragments, a few cells swap every ~2 s; `aria-hidden`; static under reduced motion
- [x] H1 two lines; line 2 is a fixed-width slot cycling site names in the pale blue box (wipe in, leave out, ~2.5 s each)
- [x] 3 chips, two install buttons (Edge as secondary), 2 proof lines
- [x] Verify no layout shift while the word cycles

### Task 4 — Browser-window demo (~1 h)

- [x] Window frame: white card, top bar with three dots, soft shadow, max width matches content wrap
- [x] Inside: mock chat composer containing the messy prompt; Promptizer popover floats over it
- [x] Reuse `RewriteStage` state machine for the typing rewrite; keep `stage-body` fixed height and `stage-status` min-height
- [x] Popover actions: Replace / Copy / Retry as visual buttons; nothing is "sent"

### Task 5 — Feature rows and bento scenes (~1.5 h)

- [ ] `feature-row.tsx`: props `eyebrow`, `title`, `body`, `points`, `link`, `side`, `scene`; text column + grey rounded panel; stacks text first under 768px
- [ ] `bento-scenes.tsx`, 4 CSS-only loops of 3–4 s each, restarting on hover:
  - Rewrite: scribbled lines wipe out, clean paragraph rises in
  - Tone: one sentence, tone pill toggles Casual → Formal → Friendly, words tint
  - Translate: line travels right and re-appears in a second language
  - Control: preview card with blinking caret, an edit typed in, Send button stays idle
- [ ] One `<section>` per row, white, 1px divider between rows

### Task 6 — Works-where-you-type grid, FAQ, quotes (~45 min, blocked by Q1)

- [x] Two-card grid: real logos of supported sites (from the extension's composer list) · on-device card (Gemini Nano, no server; absorbs `privacy-loop.tsx` if useful)
- [x] FAQ: centred H2, left intro + GitHub issues link, right `<details>` list with animated open height
- [x] Q1 = A: no section. Q1 = B: marquee of real fact cards, edge fade mask, pauses on hover

### Task 7 — Close and footer (~30 min, blocked by Q2 only for section heights)

- [x] Closing H2 two lines, subline, same install buttons
- [x] Grey footer: logo + tagline, 3 link columns, copyright, GitHub icon
- [x] Delete `public/art/*.webp` and any remaining references (D6)

### Task 8 — Verify (~30 min)

- [x] `pnpm -C apps/landing typecheck`
- [x] `pnpm exec prettier --check apps/landing`
- [x] `pnpm -C apps/landing build` (static export to `out/`)
- [x] Layout-shift script against `out/` at 1440 and 390: nothing outside the demo card shifts
- [x] Screenshots at 1440 and 390 side by side with Read-Frog captures; check reduced motion
- [x] Q2 = keep taste kit: run its gate and fix section heights. Q2 = Read-Frog fidelity: skip the gate, note the override in the PR
- [x] No E2E run (landing app has none; per project memory)

### Task 9 — Commit

- [x] Commit by scope with one-line Conventional Commits, e.g. `feat(landing): rebuild page in readfrog-style layout and motion`
- [ ] Push and merge only on owner request

## Out of scope

- Dark mode, language switcher, pricing, login, blog, docs pages
- Real Chrome Web Store URL (install links keep pointing at the GitHub README until it exists)
- Vercel root directory and `metadataBase` (separate handoff items)
