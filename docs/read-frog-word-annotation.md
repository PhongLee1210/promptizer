# Read Frog: Word Annotation Mechanism

Research notes on how the vendored [read-frog](./read-frog/) codebase (v1.x) implements word
annotation — underlining a selected word and writing its meaning between the lines. Source of
truth: `src/utils/annotate/**` and `src/entrypoints/content-runtime/selection/annotation/**`.

## What the user sees

- Select a word or phrase, click the **pen** in the selection toolbar (or press the annotate
  shortcut). The word is underlined and its translation appears directly beneath it, inside
  the line gap of the paragraph.
- **Annotation mode** (`Alt+Shift+P`, or the mode pill) annotates *every* selection
  automatically, so a whole article can be marked up while reading. Esc or the pill leaves the
  mode.
- Hovering a gloss shows a small **×** to remove that annotation.
- The gloss text is the same streaming translation the toolbar's Translate button shows, on
  the same provider — annotation is a presentation of selection translation, not a separate
  pipeline.

## Architecture

Three cooperating pieces, owned by one `AnnotationController` per page:

```
AnnotationController (controller.ts)
  ├── AnnotationRegistry   what is annotated (records keyed by id)
  ├── AnnotationMarks      the underlines — one CSS Custom Highlight   (marks.ts)
  └── AnnotationLayer      the glosses — overlay <div>s in a shadow root (layer.ts)

Selection (pen / shortcut / mode)
  → annotate(range)
       ├─ guards → offsets → registry record
       ├─ marks.add(range)                     underline
       └─ makeRoom(...)                        raise line-height for the gloss
  → translateSelection(...) → setGloss(id, gloss)
  → layer.set(record, range)                  gloss positioned from range rects

MutationObserver / removal observer / ResizeObserver
  → resolveBlock(block) → re-validate offsets → re-find by surface → repaint
```

## The annotate pipeline

`AnnotationController.annotate(range)` (`src/utils/annotate/controller.ts`):

1. **Guards** (each maps to a user-facing toast in `selection/annotation/provider.tsx`):
   - `translated`: the selection is inside already-translated content — glosses go under the
     original text only.
   - `noBlock` / `multiBlock`: the text must lie inside one "block" (paragraph-like element
     found by `findAnnotationBlock`); a selection spanning two paragraphs is refused.
   - `empty`: whitespace-only selection.
   - Upstream guards: max text length (`MAX_ANNOTATION_TEXT_LENGTH`), selections in text
     controls.
2. **Range → offsets.** `rangeToOffsets(block, range)` converts the live range into character
   offsets into the block's concatenated text, and `getBlockText(block).slice(start, end)`
   captures the **surface** (the exact string as it appears). A fresh live range is rebuilt
   from the offsets (`offsetsToRange`) — it starts in the text node holding the first
   character, so a selection that starts at the end of a preceding element (a small `@mention`,
   a timestamp) doesn't take that element's size into the measurement probe.
3. **Overlap handling.** Any existing records overlapping the new span are removed and their
   ids returned as `replaced`.
4. **Room for the gloss.** `makeRoom(block, state, probe)` decides `glossFits` (below).
5. **Record.** `{ id: uuid, block, start, end, surface, sourceId: "manual", status: "loading",
   gloss: null, glossFits, createdAt }` goes into the registry; the live range is kept in a
   parallel map; `marks.add(range)` paints the underline; `layer.set(record, range)` reserves
   the gloss slot.

`setGloss(id, gloss)` flips the record to `status: "ready"` and fills the gloss. If the block
cannot fit a gloss, the record gets an empty gloss and the user sees a "mark only" toast.

## The underline: CSS Custom Highlight API

`src/utils/annotate/marks.ts`

- One `Highlight` instance holds **every** annotated range, registered once as
  `CSS.highlights.set("read-frog-annotation", highlight)`; a `::highlight()` pseudo-element in
  the document styles paints it.
- Why: the engine paints the highlight with the text — no repositioning on scroll, and it
  costs a couple of milliseconds for a thousand ranges where wrapping text in elements costs
  ~1.5 seconds. **Nothing is written into the page's DOM**, so a page that re-renders its
  paragraphs cannot throw the marks out.
- Typed locally (`HighlightLike` shims) because lib.dom gained these APIs late.
- `supportsHighlightTextDecoration()`: Firefox paints highlights from 140 but ignores
  `text-decoration` inside `::highlight()` until 146. Where unsupported, the controller passes
  `underlineInLayer: true` and the layer draws the underline itself.

## The glosses: an overlay layer

`src/utils/annotate/layer.ts`

- The `AnnotationLayer` lives in **its own shadow root** on top of the page
  (`ANNOTATION_LAYER_Z_INDEX`, one step below the extension's popovers and the un-asked cards).
  Again, nothing is inserted into the page's own text.
- One entry per annotation: a group element with per-line fragments (a range's client rects,
  merged per line), the gloss text, and a remove button that appears on hover (150 ms grace so
  the pointer can cross the gap to it).
- **Positioning** is computed from the range's `getClientRects()` at every relayout, relative
  to the layer's host, so the containing block's placement doesn't matter and it scrolls with
  the document. Offsets are divided by the page's scale (`zoom`, `transform: scale()`), so
  glosses grow with the text they sit under.
- **Relayout** is scheduled for any scroll (sticky/fixed text moves relative to the host; text
  can scroll under a fixed header), resizes and reflows. Every relayout reads **all** rects
  first and writes **all** transforms after — interleaving the two would be a layout thrash
  per annotation.
- **Tone**: `toneForColor(color)` computes relative luminance of the text colour to pick light
  or dark styling for the remove button, so it stays visible on both dark and light pages.
- The remove button dispatches `onRemove(id)` back to the controller.

## Making room between the lines

`src/utils/annotate/leading.ts` — the part that makes interlinear glosses possible without
destroying the page's layout.

- The gap a gloss needs: `REQUIRED_GAP_PX = GLOSS_LINE_PX + GLOSS_GAP_PX + UNDERLINE_OFFSET_PX
  + 1` (a gloss line, the gap, the underline's own offset).
- **The gap is measured, not guessed**: the gap is the *used* line-height minus the glyph box
  height — NOT `line-height - font-size`, because `line-height: normal` leaves no gap at all
  for most system fonts.
- `measureLeading(block, probe)` measures a **short probe range** (24 chars of the annotated
  text's own text node), not the whole block — a superscript or inline image in the block would
  inflate the box. The probe may wrap; only the first non-empty client rect (one line's glyph
  box) is used. `probe` is the annotated text's own node when there is one, so an inline
  element with its own font is measured as itself.
- **The leading ladder**: if the current gap is insufficient, `leadingRungFor(measurement)`
  computes the needed line-height in tenths of the font size, rounded up, clamped between
  `LEADING_LADDER_MIN` and `LEADING_LADDER_MAX`. `applyLeadingRung(owner, rung)` writes it via
  a data attribute (a "rung") that document styles translate into a line-height.
- **`findLineHeightOwner`**: the rung goes on the element whose line-height the probe's line
  actually uses — the block, unless an inline ancestor of the text declares its own
  line-height (bumping the block would do nothing). Per annotation, not per block: the owner
  of one word (a `<code>` with its own) is not that of the next.
- **When no gloss fits** (`glossFits = false`), the mark still shows:
  - font size < `MIN_GLOSSED_FONT_PX` (11 px) — the text's own size, not its block's (YouTube
    comments set 10 px on a container and the real size on the text inside);
  - taller lines would be clipped or misplaced: a fixed-height box hiding its overflow, a line
    clamp that is already cutting text off (one that cuts nothing is no reason — it clamps by
    lines, not px), vertical text, an editor;
  - rungs are cleared again (`clearLeadingRung`) and the block is remembered as unfit.
- Rungs are **inherited** — a block nested in another may find its room in the outer block's
  rung — so releasing a block re-makes room for nested ones, and `releaseBlock` only clears
  the leading owners it created. Styles are adopted per shadow root and removed when the last
  block in that root goes.

## Staying correct as the page changes

The core problem: a live `Range` silently collapses when the page writes the same text into a
new text node (a framework re-render). **Offsets plus the surface string are the truth.**

- Each annotated block gets its own `MutationObserver` (`childList + characterData + subtree`)
  from its first annotation until its last. A document-wide observer watches for removals (a
  block's own observer cannot see the block itself leave the page). A `ResizeObserver`
  triggers layer relayouts.
- Mutations mark blocks dirty; a microtask resolves them:
  - `resolveBlock(block)` re-reads the block text. If `text.slice(start, end) !== surface`,
    `findNearestOccurrence(text, surface, start)` re-finds the text (it moved), and the record's
    offsets are updated. Text that is gone entirely → the annotation is removed.
  - The rebuilt range replaces the old one in the highlight and the layer.
- Removal of an annotation releases its block's observers and rungs when it was the last one;
  a `MutationObserver` has no unobserve, so the observer is disconnected and restarted over the
  blocks that remain.

## The gloss content

`src/entrypoints/content-runtime/selection/annotation/provider.tsx`:

- The gloss is produced by **`translateSelection`** — the exact call the toolbar's Translate
  button makes, on the selection-translation provider, with the page-context prompt
  (`toSelectionPromptContext`) and streaming output.
- In-flight requests register an `AbortController` keyed by record id; if the annotation is
  removed while the translation runs (or the provider unmounts), the request is aborted — a
  gloss on its way to a word the reader removed is not wanted.
- Failure paths reuse the toolbar's: Built-in-AI refusal prompts (log in / upgrade / switch to
  machine translation, with a retry that re-runs `annotate`), error toasts, analytics
  (`WORD_ANNOTATION` feature events with provider, char count, target language).
- An empty gloss output removes the record again ("annotation failed").

## Triggers and config

- Surfaces: the toolbar pen (`selection_toolbar`), the annotate shortcut (`shortcut`), and
  annotation mode (`annotation_mode`). All call the same `annotate()`.
- Annotation mode: `annotationModeAtom`, toggled by `getAnnotationModeShortcut` (default
  `Alt+Shift+P`), a pill shows while it is on, Esc leaves it, going in closes the selection
  toolbar. Every selection made while the mode is on is annotated.
- Feature switch: `selectionToolbar.annotation.enabled` in the config (a nested switch under
  the toolbar's — turning the toolbar off turns annotation off too). The annotate shortcut and
  the mode key are optional-with-defaults so pre-migration configs still parse.
- Top-frame content script only (part of the selection runtime).

## Key constants

| Constant                   | Meaning                                                |
| -------------------------- | ------------------------------------------------------ |
| `REQUIRED_GAP_PX`          | gloss line + gap + underline offset + 1                |
| `MIN_GLOSSED_FONT_PX` (11) | below this: mark but no gloss                          |
| `LEADING_LADDER_MIN/MAX`   | clamp for line-height rungs (tenths of font size)      |
| `PROBE_LENGTH` (24)        | chars measured for the leading probe                   |
| `ANNOTATION_LAYER_Z_INDEX` | `2147483644`, below popovers and un-asked cards        |
| `MAX_ANNOTATION_TEXT_LENGTH` | upstream guard on selection length                  |

## File map

| Concern                          | File                                                            |
| -------------------------------- | --------------------------------------------------------------- |
| Controller (orchestration)       | `src/utils/annotate/controller.ts`                              |
| Registry (records)               | `src/utils/annotate/registry.ts`                                |
| Underline (CSS highlight)        | `src/utils/annotate/marks.ts`                                   |
| Gloss layer (overlay)            | `src/utils/annotate/layer.ts`                                   |
| Line-height room                 | `src/utils/annotate/leading.ts`                                 |
| Offsets ↔ ranges, block finding  | `src/utils/annotate/text-offsets.ts`                            |
| Document/shadow styles           | `src/utils/annotate/styles.ts`                                  |
| React binding, triggers, gloss   | `src/entrypoints/content-runtime/selection/annotation/provider.tsx` |
| Mode pill UI                     | `…/annotation/mode-pill.tsx`, `atoms.ts`, `use-mode-shortcut.ts` |

## Takeaways worth copying

1. **Store character offsets + the surface string, never trust a live Range** across page
   re-renders; re-find by string when the text moves.
2. **CSS Custom Highlight API for text marks** — engine-painted, DOM-untouched, cheap at
   scale; keep a layer-drawn fallback for browsers that can't decorate highlights.
3. **Render overlays in your own shadow root**, positioned from range rects, with a
   read-all-then-write-all relayout to avoid layout thrash.
4. **Measure the actual used leading** (probe a short range's glyph box), apply the minimum
   ladder rung on the true line-height owner, and degrade to mark-only when the box clips.
