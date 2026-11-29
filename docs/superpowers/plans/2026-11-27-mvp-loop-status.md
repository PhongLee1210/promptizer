# Promptizer MVP — loop status ledger

Driven by `/mvp-loop` (`.claude/commands/mvp-loop.md`), every 2 hours. States: READY · IN-PROGRESS · NEEDS-REVIEW · VERIFIED · FAILED · BLOCKED-DECISION · PENDING (deps not met) · DONE (verified before loops started) · NEEDS-MANUAL (automated part green; owner check left) · NEEDS-SUPABASE (static review PASS; Supabase-backed node/e2e suites must run before VERIFIED).

## Next loop

1. **Owner decisions.**
   - `decisions/T-6.3.1.md` (conflict rule; rec. A) blocks T-6.3.2 and T-6.3.5, which are the last Epic 6 build tasks.
   - `decisions/T-6.1.2.md`: the owner built option A in #37. Write `APPROVED: A` so the file matches.
   - `decisions/T-2.4.3-token-reach.md`: also covers F-18.
   - `T-3.0.1.md` and `T-3.1.1.md` are still blank, though the owner's PRs treat both as A.
2. **Review.** #44 (T-6.3.3) PASSED at 09a7884 in loop 16, so T-6.3.3 is VERIFIED. The test-only 0a6ff58 also had a fresh-verifier PASS in loop 17b (E2E 129/129 ×3).
3. **T-6.2.3 (#45):** the owner runs `pnpm -C apps/chrome-extension run test:e2e:web-link` locally (needs `apps/web/.env` and Supabase). If it is green, T-6.2.3 → VERIFIED. Cloud can't run it (F-1).
4. **F-19 is settled in #47 (`mvp/T-6.1.4-save-close-guard`, base #44, head f3e5879). Loop 18 fresh verifier PASS.**
   - #46's unique parts (inline 422 title error, the check that sign-out wipes the first-save flag) were ported in 330a531.
   - The verifier found that an outside click, a chip click and a composer click each still closed the step mid-save, which allowed a duplicate POST. Fixed in 8420c60 and f3e5879.
   - Final: unit 53/53, E2E 140/140, duplicate-save probe 7/7.
   - #46 is superseded (comment posted). The owner should close #46.
   - Ticking T-6.1.4 boxes is not needed; T-6.1.4 is already VERIFIED.
5. **F-20 is settled (loop 19).** Three stacked drafts, each with a fresh-verifier PASS: #48 (write path 408/429 → busy, ef222a9) ← #49 (a throttled token renewal → busy and keeps the session, e90f080 + test-only e61ed84) ← #50 (library snapshot refresh 408/429 → busy, fa7885e). Nothing left to review in cloud. #47 and #48 are siblings on #44 and touch different files.
6. **F-18 (medium):** worker vs popup renewal guards. It needs an owner call.
7. **Stack (bottom → top):** main ← #11 ← … ← #41 ← #42 ← #43 ← #44 ← #47 (F-19); #44 ← #48 ← #49 ← #50 (F-20); #46 is superseded.
   - #45 (T-6.2.3) sits on #43, in parallel with #44.
   - #33 (F-15) sits on #32, in parallel with #37.
   - Off `main`: #9, #10 (← #12), #27, #30, #34 ← #35 ← #36.
8. **Supabase is still unreachable from cloud (F-1; health probe 000 in loop 17).**
9. **No cloud-actionable build work remains.** Every open task waits on an owner decision (T-6.3.1 → T-6.3.2, T-6.3.5), on Supabase (NEEDS-SUPABASE rows, T-6.2.3), on all epics (Epic 7), or on an owner call (F-18, F-21). Until one of these changes, the next loop should be a short no-op check. Optional low polish, if a loop has spare time: the #50 test asserts only the start of the busy copy (`startsWith`).

Cloud E2E recipe (extension): run per app, not through turbo (turbo strips env): `cd apps/chrome-extension && CI=1 PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium xvfb-run -a pnpm run test`. A single suite: copy `e2e/shim/e2e-fake-nano.content.ts` to `src/entrypoints/`, `pnpm build`, `xvfb-run -a node e2e/tests/<suite>.mjs`, then delete the shim copy and rebuild. Kill stale node/chromium if port 4173 is busy.

## Open findings

- **F-1 · high · blocker (owner)** — Loop 2: Supabase env vars are now set, but the cloud network policy blocks the Supabase host (egress proxy 403, `curl` → 000), so auth/prompts suites fail with 502 / cancelled. Fix: allow `*.supabase.co` in the cloud environment network policy. Originally: no Supabase env vars, so `apps/web` Supabase node suites (prompts API, ownership, accounts) and `e2e/run.mjs` never run. Epic 3 endpoint/page tasks cannot reach VERIFIED. Fix: add the `apps/web/.env.example` vars as cloud environment secrets, or run both suites locally and record the result here.
- **F-2 · medium · T-3.2.4 · VERIFIED loop 10** — #12 fresh verifier PASS (typecheck, prettier, build without Supabase, `next start` runtime check of root `error.tsx` and `global-error.tsx`). Optional polish: `global-error.tsx` lacks theme boot/Inter font; sign-in "Go to all prompts" round-trips to sign-in. Loop 7: remainder fixed in draft PR #12 (stacked on #10): root `error.tsx` + `global-error.tsx`, static green and runtime-checked in `next dev`. Original: No `error.tsx`; failed list/prompt loads hit Next's default error page (dead end). Fix PR #10 VERIFIED by owner 2026-11-28 (local `make verify` green, web tests 76/76); awaiting merge. Remaining: no `global-error.tsx` / root `error.tsx`, so `/`, `/m`, `/account/password`, `/sign-in`, `/sign-up` still hit Next's default error page.
- **F-3 · low · T-3.4.3** — Delete e2e did not check category list removal or that Cancel keeps the prompt. Fix PR #9 VERIFIED by owner 2026-11-28 (local `pnpm -C apps/web run test:e2e` all passed with real Supabase); awaiting merge. Nit: `check("cancel returns to the prompt", true)` at run.mjs:1110 is vacuous; fold into the new check.
- **F-4 · low · T-3.3.2 · product** — Browser back/forward from the editor is not warned, only flushed via keepalive. Decide whether that meets "warns once".
- **F-5 · low · T-3.2.2 · product** — Cards show `updated` time; created date only as a tooltip. Decide if "timestamps" needs both visible.
- **F-6 · low · T-3.1.2** — Render-failure inline alert (`markdown-preview.tsx` error boundary) has no test.
- **F-7 · low · T-3.0.1** — Text limit (20 000 code points) is app-only; `prompt_version.body` has no DB check. Folded into the T-3.0.1 decision.
- **F-9 · medium · T-3.2.4** — PR #10 adds no e2e coverage for the error boundary (failed load shows Try again / Go to all prompts, retry recovers, missing prompt still 404). Also low: `error` prop/digest unused; error screen replaces the app shell.
- **F-10 · medium · Journey A (pre-existing on `main`) · VERIFIED loop 9** — After any result, `pendingEditor` stayed pinned to that editor, so on a page with two editors the chip never followed focus. Fix: draft PR #27 (base `main`). Loop 9 verifier caught a regression (Replace from a reopened Recent result was a no-op); fixed in 5715553 (`applySuggestion` uses `anchorEditor()`, `history.mjs` check). Re-verify PASS: unit 12/12, E2E 40/40. NEEDS-MANUAL on ChatGPT's edit-message box.
- **F-11 · low · T-5.1.5** — Popup said "1 prompts, 0 packs". Fix: draft PR #31 (stack tip).
- **F-12 · low · docs · VERIFIED loop 9** — README, features.md, architecture.md and CONTRIBUTING.md claimed no network calls after Epic 2 shipped sign-in. Fix: draft PR #30 (T-7.2.3), follow-up b9d11b9. PASS.
- **F-13 · high · T-5.3.1 · VERIFIED loop 9** — A library refresh in flight at sign-out (or during a sign-in as another account) wrote the old library back; loop 9 found the same race in session renewal (credentials and `signedIn` flag written back after sign-out, A's renewal overwriting B). All fixed in #32 (cbc1124, 5c22c9f, a9ebd46): `credentialChangeCount` snapshotted before the session read, bumped before and after a sign-in's writes, renewals dropped while a sign-in is writing. 7 race unit tests with a FIFO delayed store; fresh verifier PASS with 8 interleaving probes.
- **F-14 · medium · T-5.2.1 · partly fixed** — The content script no longer reads the session (separate `promptizer.signedIn` flag; picker dismissed on sign-out, both in #32). Remainder: tokens still reach content-script `storage.onChanged` listeners because session and flag share one `storage.local.set`, and `storage.local` can't be locked to trusted contexts. Owner decision: `decisions/T-2.4.3-token-reach.md` (rec. A).
- **F-15 · low · T-2.4.3 (pre-existing) · VERIFIED loop 10** — Fixed in draft PR #33 (stacked on #32): renewals shared per refresh token. Fresh verifier PASS: unit 35/35, E2E 75/75, 3 race probes. Residual (low): (a) a `store.load()` delayed past settle+cleanup could still start a second renewal with the old token (not reachable with ordered `storage.local`); (b) the map is per JS context (two popups renew separately); (c) a dropped renewal still returns `ok`, never `retryable`. Original: Two concurrent renewals of the same refresh token: if the second is rejected (refresh-token reuse), it clears the session the first just saved. Fix: share one in-flight renewal in `session-manager.ts`. Also low: a dropped renewal returns `ok` with whatever is stored, never `retryable`.
- **F-16 · info · release (T-7.3.2) · assert half VERIFIED loop 11** — Exact `["activeTab","storage"]` assert in draft PR #34 (base `main`): loop 11 fresh verifier PASS (9 drift probes, unit 12/12, E2E 37/37, assert wired into build/zip/CI/release). The verifier found that `optional_permissions` / `optional_host_permissions` were unchecked; fixed in draft PR #35 (base #34), loop 12 fresh verifier PASS (13 probes, unit 12/12, E2E 37/37). The no-message low note is fixed in draft PR #36 (base #35), loop 13 fresh verifier PASS (17 probes, unit 12/12, E2E 37/37); nit fixed loop 14 in 1e7da52 on #36, loop 15 fresh verifier PASS (6 probes). Low leftover: `2>/dev/null` reports any jq failure (even jq missing) as "not valid JSON". Remaining: `WXT_API_ORIGIN` for release. Original: `API_ORIGIN` falls back to `http://localhost:3000`; the release build must set `WXT_API_ORIGIN` to the production HTTPS origin. Also `assert-manifest.sh` only asserts empty `host_permissions` and no `offscreen`, not the exact `storage`/`activeTab` list the docs say is "asserted on every build".
- **F-17 · high · T-6.1.2/T-6.1.3 · VERIFIED loop 15** — #40 fresh verifier PASS. Residual low: (a) the post-write check after sign-out + sign-in as B clears B's cache and notice flag (B resyncs); (b) theoretical: sign-out and sign-in as B both completing before the first check with no onChanged delivered would write A's prompt into B's cache; comparing stored `user.id` would close it. Original: — Loop 15 verifier (reproduced): a save finishing after sign-out wrote `promptizer.librarySnapshot` and `promptizer.firstSaveNoticeShown` back into storage (content-script cache merge had no guard). Also medium: a save with no synced cache stamped `fetchedAt: now`, hiding the rest of the library for 15 min. Fix: draft #40 (base #39), signed-in change counter + storage re-check before and after the writes, `fetchedAt: 0` when unsynced; new E2E checks fail without the fix (11/13), pass with it.
- **F-18 · medium · T-6.1.2 / T-2.4.3 · owner** — `entrypoints/background.ts` builds a second `accountSession`; its in-memory `credentialChangeCount` and shared-renewal map can't see the popup's. A worker renewal overlapping a sign-out can write the session back; popup + worker renewing the same refresh token at once can sign the user out (reuse rejection → `clearCredentials`). Reasoned from code, not reproduced. Needs a storage-level guard (e.g. renew only in the worker, popup asks it via message). Decide alongside `decisions/T-2.4.3-token-reach.md`.
- **F-20 · low · T-6.3.3 · VERIFIED loop 19** — #48 (base #44, ef222a9): 408/429 on save, edit and delete → `busy`, with "Promptizer is busy right now, so nothing changed. Wait a moment and retry." and Retry kept. Fresh verifier PASS: unit 53/53, E2E 130/130 ×2, 408/429 mutations caught. It found two residual copy gaps, both fixed and fresh-verified the same loop. #49 (base #48, e90f080 + test-only e61ed84): a 408/429/`rate_limited` token renewal → auth `busy`, and the session is kept, because `isTransientAuthFailure` covers `retryable` and `busy`; the write then shows the busy copy (unit 55/55, E2E 130/130, 6 probes). #50 (base #49, fa7885e): a 408/429 on the library snapshot → busy banner text in the popup (unit 56/56, E2E 130/130, 5 probes). Remaining nits: the #50 test uses `startsWith` on the copy; a non-408/429 response with `rate_limited` still reads "Couldn't reach" (same as prompt-client); a busy-copy regression in the save E2E shows up as a wait timeout. `Retry-After` is still ignored (accepted). Original: 429 and 408 are retryable, as they should be, but show "Couldn't reach Promptizer… check your connection", although the server was reached.
- **F-21 · info · T-6.3.3 · owner** — A 502, 504 or 408 on POST says "nothing changed" and offers Retry. A gateway can time out after the origin has already created the prompt, so Retry can create a duplicate. This is an accepted earlier design, flagged for the owner (an idempotency key would close it).
- **F-19 · low · T-6.1.2/T-6.1.4 · VERIFIED loop 18** — #47 at f3e5879, fresh verifier PASS after 3 rounds. While a save is in flight, Close, Escape, outside clicks, chip clicks and editor focus are all locked; a same-view re-render no longer creates a second Save; the 422 title error shows inline with `aria-invalid`; plus the Cancel, notice and flag-wipe checks. #46 is superseded (owner to close). Residual (accepted): turning the extension off from the popup, or the page removing the editor, still closes an in-flight step; the late-result render guard has no E2E check, because no user path changes the view mid-save any more.
- **F-8 · NEEDS-MANUAL · T-1.1.7** — Journey A smoke with the unpacked build (chip appears, one real Nano rewrite). Cloud cannot run it.

Proposed Serena memory edit (apply to `web_prompts` once PR #10 merges): "Load failures under prompts are caught by error.tsx in both trees (shared components/prompts-error-state.tsx). Retry does router.refresh()+reset() in startTransition, since reset() alone doesn't re-fetch the server page. error.tsx keeps notFound() 404 status; loading.tsx does not."

## Tasks

| Task | Title | Type | ⇉ | State | Branch | Base | PR |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-1.1.1 | Workspace layout & orchestration decision | decision |  | DONE | | | |
| T-1.1.2 | Scaffold the workspace root | infra |  | DONE | | | |
| T-1.1.3 | Move the extension into its app slot | infra |  | DONE | | | |
| T-1.1.4 | Shared-definitions package shell | infra | ⇉ | DONE | | | |
| T-1.1.5 | Contributor docs point at the new layout | docs | ⇉ | DONE | | | |
| T-1.1.6 | Remove stale artifacts | debt | ⇉ | DONE | | | |
| T-1.1.7 | Full workspace verify pass | qa |  | NEEDS-MANUAL |  |  |  |
| T-2.0.1 | Backend stack & skeleton decision | decision |  | DONE | | | |
| T-2.0.2 | Backend app scaffold in the workspace | infra |  | DONE | | | |
| T-2.0.3 | Account persistence decision | decision |  | DONE | | | |
| T-2.0.4 | Persistence foundation | infra |  | DONE | | | |
| T-2.1.1 | Credential hashing & verification | feat |  | DONE | | | |
| T-2.1.2 | Registration endpoint | feat |  | DONE | | | |
| T-2.1.3 | Sign-up page | feat | ⇉ | DONE | | | |
| T-2.1.4 | Registration tests | test | ⇉ | DONE | | | |
| T-2.2.1 | Dashboard session approach decision | decision |  | DONE | | | |
| T-2.2.2 | Sign-in & sign-out endpoints | feat |  | DONE | | | |
| T-2.2.3 | Session expiry behavior | feat |  | DONE | | | |
| T-2.2.4 | Route guard with return-to | feat |  | DONE | | | |
| T-2.2.5 | Sign-in page UI | feat | ⇉ | DONE | | | |
| T-2.2.6 | Session tests | test | ⇉ | DONE | | | |
| T-2.3.1 | Change-password endpoint | feat |  | DONE | | | |
| T-2.3.2 | Change-password page | feat | ⇉ | DONE | | | |
| T-2.3.3 | Change-password tests | test | ⇉ | DONE | | | |
| T-2.4.1 | Extension credential flow decision | decision |  | DONE | | | |
| T-2.4.2 | Extension auth client | feat |  | DONE | | | |
| T-2.4.3 | Credential persistence & renewal | feat |  | DONE | mvp/T-2.4.3-shared-renewal | mvp/T-5.3.1-wipe-race | F-15 fix #33 (VERIFIED loop 10); token-reach decision pending |
| T-2.4.4 | Account screen in the popup | feat | ⇉ | DONE | | | |
| T-2.4.5 | Extension auth tests | test |  | DONE | | | |
| T-3.0.1 | Prompt & pack data-shape decision | decision |  | BLOCKED-DECISION |  |  | decisions/T-3.0.1.md |
| T-3.0.2 | Prompt persistence, owner-scoped | infra |  | NEEDS-SUPABASE | main |  |  |
| T-3.1.1 | Markdown rendering & sanitization decision | decision |  | BLOCKED-DECISION |  |  | decisions/T-3.1.1.md |
| T-3.1.2 | Markdown preview helper | feat |  | NEEDS-SUPABASE | main |  | blocked by T-3.1.1 approval |
| T-3.1.3 | Create-prompt endpoint | feat |  | NEEDS-SUPABASE | main |  |  |
| T-3.1.4 | New-prompt page | feat | ⇉ | NEEDS-SUPABASE | main |  |  |
| T-3.1.5 | Prompt view page | feat | ⇉ | NEEDS-SUPABASE | main |  |  |
| T-3.1.6 | Ownership isolation tests | test | ⇉ | NEEDS-SUPABASE | main |  |  |
| T-3.2.1 | List endpoint | feat |  | NEEDS-SUPABASE | main |  |  |
| T-3.2.2 | Prompt list page | feat | ⇉ | NEEDS-SUPABASE | main |  |  |
| T-3.2.3 | Search & pack filter controls | feat |  | BLOCKED-DECISION | main |  | pack filter = category; re-check after T-3.0.1 |
| T-3.2.4 | Empty & no-result states | feat | ⇉ | VERIFIED | mvp/T-3.2.4-error-boundary | main | #10; F-2 follow-up #12 (VERIFIED loop 10, base #10) |
| T-3.2.5 | List tests | test | ⇉ | NEEDS-SUPABASE | main |  |  |
| T-3.3.1 | Update endpoint | feat |  | NEEDS-SUPABASE | main |  |  |
| T-3.3.2 | Editor page with live preview | feat |  | NEEDS-SUPABASE | main |  |  |
| T-3.3.3 | Auto-save client | feat |  | NEEDS-SUPABASE | main |  |  |
| T-3.3.4 | Auto-save tests | test | ⇉ | NEEDS-SUPABASE | main |  |  |
| T-3.4.1 | Delete endpoint | feat |  | NEEDS-SUPABASE | main |  |  |
| T-3.4.2 | Delete confirmation flow | feat | ⇉ | NEEDS-SUPABASE | main |  |  |
| T-3.4.3 | Delete tests | test | ⇉ | VERIFIED | mvp/T-3.4.3-delete-tests | main | #9 |
| T-4.1.1 | Pack persistence & endpoints | feat |  | NEEDS-SUPABASE | mvp/T-4.1.1-pack-endpoints | main | #11 (owner-built; owner reports 82/82 live; cloud static PASS) |
| T-4.1.2 | Pack management UI | feat | ⇉ | NEEDS-SUPABASE | mvp/T-4.1.2-pack-ui | mvp/T-4.1.1-pack-endpoints | #13 (owner-built; owner reports web tests + e2e green live) |
| T-4.1.3 | Pack-deletion preservation tests | test | ⇉ | NEEDS-SUPABASE | | | no own PR: owner reports covered by #11 preservation tests + #13 packJourney; not separately verified |
| T-4.2.1 | Membership endpoints | feat |  | NEEDS-SUPABASE | | | no own PR: owner reports satisfied by existing `PATCH categoryId` under single-pack (T-3.0.1 A) |
| T-4.2.2 | Membership UI | feat |  | NEEDS-SUPABASE | mvp/T-4.2.2-pack-membership-ui | mvp/T-4.3.1-pack-view | #15 (owner-built) |
| T-4.2.3 | Membership & count tests | test | ⇉ | NEEDS-SUPABASE | mvp/T-4.2.2-pack-membership-ui | | covered inside #15 (owner) |
| T-4.3.1 | Pack view page | feat |  | NEEDS-SUPABASE | mvp/T-4.3.1-pack-view | mvp/T-4.1.2-pack-ui | #14 (owner-built) |
| T-4.3.2 | Navigation orientation pass | feat |  | NEEDS-SUPABASE | mvp/T-4.3.2-nav-orientation | mvp/T-4.2.2-pack-membership-ui | #16 (owner-built; sidebar pack counts deferred by owner) |
| T-5.1.1 | Snapshot & cache decision | decision |  | DONE | | | owner-approved option A per #17/#18 bodies; no decision file on loop-state |
| T-5.1.2 | Library snapshot endpoint | feat |  | NEEDS-SUPABASE | mvp/T-5.1.2-snapshot-endpoint | mvp/T-4.3.2-nav-orientation | #17 (owner-built; owner reports 85/85 live) |
| T-5.1.3 | Extension cache layer | feat |  | VERIFIED | mvp/T-5.1.3-extension-cache | mvp/T-5.1.2-snapshot-endpoint | #18 (owner-built; cloud unit+E2E green) |
| T-5.1.4 | Refresh flow | feat |  | VERIFIED | mvp/T-5.1.4-refresh-flow | mvp/T-5.1.3-extension-cache | #19 (owner-built; cloud unit+E2E green) |
| T-5.1.5 | Sync status display | feat | ⇉ | NEEDS-MANUAL | mvp/T-5.1.5-sync-status | mvp/T-5.1.4-refresh-flow | #20 (owner-built); plural fix #31 |
| T-5.1.6 | Sync tests | test | ⇉ | VERIFIED | mvp/T-5.1.6-sync-tests | mvp/T-5.3.1-sign-out-wipe | #22 (fresh verifier PASS) |
| T-5.2.1 | Rail "My Prompts" item | feat |  | VERIFIED | mvp/T-5.2.1-rail-my-prompts | mvp/T-5.1.6-sync-tests | #23 (verifier PASS; token-read and picker-on-sign-out fixes in #32); real-site look NEEDS-MANUAL |
| T-5.2.2 | Picker UI | feat |  | VERIFIED | mvp/T-5.2.2-picker-ui | mvp/T-5.2.1-rail-my-prompts | #24 (verifier PASS); real-site look and keyboard NEEDS-MANUAL |
| T-5.2.3 | Insert into preview | feat |  | VERIFIED | mvp/T-5.2.3-insert-into-preview | mvp/T-5.2.2-picker-ui | #25 (verifier PASS) |
| T-5.2.4 | Offline read-only behavior | feat |  | VERIFIED | mvp/T-5.2.4-offline-picker | mvp/T-5.3.2-wipe-tests | #28 (verifier PASS; box 2 moved to T-6.3.4) |
| T-5.2.5 | Picker tests | test | ⇉ | VERIFIED | mvp/T-5.2.5-picker-tests | mvp/T-5.2.4-offline-picker | #29 (verifier PASS) |
| T-5.3.1 | Sign-out wipe | feat |  | VERIFIED | mvp/T-5.3.1-sign-out-wipe | mvp/T-5.1.5-sync-status | #21 + fixes in #32 (library-wipe race, session-renewal race; loop 9 fresh verifier PASS at a9ebd46) |
| T-5.3.2 | Wipe tests | test | ⇉ | VERIFIED | mvp/T-5.3.2-wipe-tests | mvp/T-5.2.3-insert-into-preview | #26 + race tests in #32 (unit 34/34, E2E 75/75; loop 9 PASS) |
| T-6.1.1 | Save-prompt endpoint | feat |  | NEEDS-SUPABASE | main | | no new endpoint: existing `POST /api/prompts` (T-3.1.3) meets all 3 boxes; see decisions/T-6.1.2.md |
| T-6.1.2 | Rail "Save prompt" action + title step | feat |  | VERIFIED | mvp/T-6.1.2-save-prompt-rail | mvp/T-5.3.1-wipe-race | #37 (owner-built, option A worker relay) + F-17 fix #40 (`mvp/T-6.1.2-save-race`, base #39; loop 15 fresh verifier PASS) |
| T-6.1.3 | One-time first-save notice | feat | ⇉ | VERIFIED | mvp/T-6.1.3-first-save-notice | mvp/T-6.1.2-save-prompt-rail | #38 (owner-built) + F-17 fix #40 (loop 15 PASS) |
| T-6.1.4 | Save flow tests | test | ⇉ | VERIFIED | mvp/T-6.1.4-save-flow-tests | mvp/T-6.1.3-first-save-notice | #39 (owner-built; loop 15 verifier PASS); F-19 fix #47 (`mvp/T-6.1.4-save-close-guard`, base #44; loop 18 fresh verifier PASS at f3e5879); #46 superseded |
| T-6.2.1 | Edit push from the extension | feat |  | VERIFIED | mvp/T-6.2.1-edit-push | mvp/T-6.3.4-offline-save | #42 (loop 16 fresh verifier PASS at 3f15356 + 010deec; box 3 inline display verified in #43) |
| T-6.2.2 | Edit UI in the picker | feat |  | VERIFIED | mvp/T-6.2.2-picker-edit | mvp/T-6.2.1-edit-push | #43 (loop 16: verifier at 7e1f84d met all boxes; medium PATCH-404 fix e8264aa re-verified PASS; low visible "Deleting…" carried into the #44 fix); real-site look NEEDS-MANUAL |
| T-6.2.3 | Edit sync tests | test | ⇉ | NEEDS-SUPABASE | mvp/T-6.2.3-edit-sync-tests | mvp/T-6.2.2-picker-edit | #45 (loop 17: real-backend web-link journey extended; prettier + node --check + CI green; another session added picker-list waits in 837c5aa, CI green; journey not run, F-1). Loop 17b static review at 823f8fa found 2 blocking journey bugs, both fixed in 837c5aa: the edit wait targeted a title the title-only search had filtered out, and the delete wait returned while the list was hidden. Selectors, cache shape and API checked against the code |
| T-6.3.1 | Conflict detection decision | decision |  | BLOCKED-DECISION | | | decisions/T-6.3.1.md |
| T-6.3.2 | Conflict refusal & "updated elsewhere" UI | feat |  | PENDING | | | |
| T-6.3.3 | Network error retry states | feat |  | VERIFIED | mvp/T-6.3.3-retry-states | mvp/T-6.2.2-picker-edit | #44 (loop 16: three verifier rounds; fixes abe34a0 + 09a7884; final PASS at 09a7884, E2E 129/129 ×2 + prompt-picker 54/54 ×3, CI green). Low: no E2E check of the "Saved" aria-label after a retry. Another session then pushed test-only 0a6ff58 (picker click retries, 408 unit check; CI green); product code unchanged since the verified 09a7884. F-20 busy-message fixes #48 ← #49 ← #50 (`mvp/T-6.3.3-busy-retry`, `-busy-refresh`, `-busy-snapshot`), all fresh-verifier PASS in loop 19 |
| T-6.3.4 | Offline save disabled state | feat | ⇉ | VERIFIED | mvp/T-6.3.4-offline-save | mvp/T-6.1.2-save-race | #41 (loop 15 fresh verifier PASS incl. keyboard/toggle probes; also T-5.2.4 box 2) |
| T-6.3.5 | Conflict & error tests | test | ⇉ | PENDING | | | |
| T-7.1.1 | Journey A regression pass | qa |  | PENDING | mvp/T-7.1.1-release-anchor-editor | main | F-10 fix #27 VERIFIED loop 9 (5715553); the pass itself waits for all epics |
| T-7.1.2 | Journey B end-to-end pass | qa |  | PENDING | | | |
| T-7.1.3 | Journeys C & D pass | qa | ⇉ | PENDING | | | |
| T-7.2.1 | Privacy principles verification | qa |  | PENDING | | | |
| T-7.2.2 | Documentation update | docs | ⇉ | PENDING | | | |
| T-7.2.3 | Permission-change explanation | docs | ⇉ | VERIFIED | mvp/T-7.2.3-network-reach | main | #30 (loop 9 fresh verifier PASS at b9d11b9; store declaration draft in PR body) |
| T-7.3.1 | Service deployment & smoke test | infra |  | PENDING | | | |
| T-7.3.2 | Extension version bump & release | feat |  | PENDING | mvp/T-7.3.2-assert-permissions | main | F-16 assert fix #34 (VERIFIED loop 11), optional-permissions follow-up #35 (VERIFIED loop 12), failure-message follow-up #36 (`mvp/T-7.3.2-assert-messages`, VERIFIED loop 13, nit 1e7da52 VERIFIED loop 15); the release itself waits for all epics |

## Loop log

- 2026-11-27 — ledger created; no loop run yet.
- 2026-11-27 loop 1 (cloud, ~45 min) — `main` abf75d2: typecheck, format, build green; extension unit+E2E green (cloud recipe above); web node tests 50/50 but Supabase suites skipped (F-1). Two fresh verifiers audited Epic 3 on `main`: 75 checkboxes, T-3.0.1 FAIL (no pack entity; packs removed in 94f9045), T-3.1.1 PARTIAL (no decision record), 3 PARTIAL in 3.2.4/3.4.3, rest static PASS. Wrote decisions T-3.0.1 (options A–D, rec. B) and T-3.1.1 (rec. A). Opened draft PRs #9 (T-3.4.3 delete e2e) and #10 (T-3.2.4 error boundaries). Phase 5 sweep skipped: dashboard needs Supabase, no logged-in browser in cloud. Findings F-1–F-8 opened. No plan boxes ticked (nothing VERIFIED).
- 2026-11-27 loop 2 (cloud, ~20 min) — Decisions T-3.0.1 / T-3.1.1 still unapproved; `main` unchanged (abf75d2), extension E2E green again. Supabase env vars now present but host blocked by network policy: web tests 52 pass / 12 fail (Supabase suites only), F-1 updated. Fresh verifier: PR #9 and #10 static PASS (typecheck, prettier, build green, no new test failures) → NEEDS-SUPABASE. Opened F-9; F-2/F-3 notes updated. No new builds (critical path blocked), no plan boxes ticked. Phase 5 sweep skipped (no dashboard backend). Owner notified.
- 2026-11-27 loop 3 (cloud, ~5 min) — No-op. Decisions T-3.0.1 / T-3.1.1 still have empty `APPROVED:`; `main` unchanged (abf75d2, already verified green in loops 1–2); open drafts #9/#10 unchanged, no owner comments; Supabase host still refused by egress proxy (403, F-1). Critical path fully blocked on the owner, and "Next loop" item 4 is gated on owner opt-in, so nothing dispatched. No tasks moved, no PRs opened. Owner not re-notified (same blockers as loop 2).
- 2026-11-28 loop 4 (cloud, ~3 min) — No-op. Decisions T-3.0.1 / T-3.1.1 still have empty `APPROVED:`; `main` unchanged (abf75d2); drafts #9/#10 unchanged since 2026-11-27, no owner comments; Supabase host still refused by egress proxy (403, F-1). Nothing dispatched; no tasks moved, no PRs opened. Owner not re-notified (same blockers as loop 2).
- 2026-11-28 loop 5 (cloud, ~3 min) — No-op. Decisions T-3.0.1 / T-3.1.1 still have empty `APPROVED:`; `main` unchanged (abf75d2); drafts #9/#10 unchanged since 2026-11-27, no owner comments; Supabase health probe still 000 (F-1). Nothing dispatched; no tasks moved, no PRs opened. Owner not re-notified (same blockers as loop 2).
- 2026-11-28 loop 6 (cloud, ~3 min) — No-op. Decisions T-3.0.1 / T-3.1.1 still have empty `APPROVED:`; `main` unchanged (abf75d2); drafts #9/#10 unchanged since 2026-11-27, no owner comments; Supabase health probe still 000 / proxy 403 (F-1). Nothing dispatched; no tasks moved, no PRs opened. Owner not re-notified (same blockers as loop 2).
- 2026-11-28 — owner verified PR #10 locally (comment on #10): T-3.2.4 → VERIFIED, plan boxes ticked.
- 2026-11-28 — owner verified PR #9 locally with real Supabase e2e (comment on #9): T-3.4.3 → VERIFIED, plan boxes ticked.
- 2026-11-28 loop 7 (cloud, ~25 min) — Decisions T-3.0.1 / T-3.1.1 still have an empty `APPROVED:`. `main` unchanged (abf75d2). Found owner-built draft PR #11 (T-4.1.1, category-as-pack, the body says T-3.0.1 approved as A). Static review in cloud: typecheck, prettier and build pass; web tests 52/12, same as `main` (the 12 failures are Supabase suites, F-1); code follows the prompt-route patterns (nit: category ids are validated with `isPromptId`) → NEEDS-SUPABASE. Built F-2 remainder: draft PR #12 `mvp/T-3.2.4-global-error` → base #10 (root `error.tsx` + `global-error.tsx`, `PromptsErrorState` takes `description`). Typecheck, prettier and build pass; Playwright check against `next dev` with a temporary throwing page shows the boundary, Try again and the `/prompts` link. T-4.1.2 not started: the decision file is still unapproved. Supabase still proxy 403. Owner notified about the decision-file mismatch.
- 2026-11-28 loop 8 (cloud, ~95 min) — Decision files T-3.0.1 / T-3.1.1 are still unapproved, but the owner built and opened Epic 4–5 drafts #13–#20 overnight (treating T-3.0.1 and T-5.1.1 as A). Cloud checks at stack tip #20: extension typecheck, unit 25/25, E2E green; web typecheck and build pass; web tests fail only in the Supabase suites (F-1, proxy still 403). Reviewed #18/#19 code → T-5.1.3 and T-5.1.4 VERIFIED. Built the rest of Epic 5 as stacked drafts: #21 T-5.3.1, #22 T-5.1.6, #23 T-5.2.1, #24 T-5.2.2 (picker), #25 T-5.2.3, #26 T-5.3.2, #28 T-5.2.4, #29 T-5.2.5, #31 plural fix. Off `main`: #27 F-10 Journey A anchor-editor fix (E2E fails on `main`, passes with fix) and #30 T-7.2.3 docs. A fresh verifier passed 7 of 9; it failed T-5.3.1 and T-5.3.2 on the refresh-after-wipe race. Fixed in #32 with F-13 and F-14 plus 2 low items. Wrote decisions T-6.1.2 (write channel) and T-6.3.1 (conflict rule); Epic 6 is blocked on them. T-6.1.1 is met by the existing `POST /api/prompts`. Plan boxes ticked: T-5.1.3, T-5.1.4, T-5.1.6, T-5.2.1, T-5.2.2, T-5.2.3, T-5.2.4 (boxes 1 and 3), T-5.2.5. All PR CI suites green.
- 2026-11-28 loop 9 (cloud, ~45 min) — Decisions T-3.0.1 / T-3.1.1 / T-6.1.2 / T-6.3.1 still unapproved; `main` unchanged (abf75d2); Supabase still proxy 403 (F-1). Fresh verifiers on #32, #27, #30: all three first returned findings. #30: leftover no-server/no-network claims → fixed b9d11b9 (PR body store draft corrected) → PASS. #27: Recent-result Replace regression → fixed 5715553 → PASS. #32: session-renewal race resurrected credentials after sign-out → fixed in three rounds (cbc1124, 5c22c9f, a9ebd46), each re-verified by a fresh agent → PASS (unit 34/34, E2E 75/75). T-5.3.1, T-5.3.2, T-7.2.3 → VERIFIED, plan boxes ticked; evidence comments on #27 and #30. Wrote `decisions/T-2.4.3-token-reach.md` for the F-14 remainder. Opened F-15, F-16. Phase 5 sweep skipped (no logged-in browser, dashboard needs Supabase). Another session concurrently noted 5715553/cbc1124 in this ledger; merged.
- 2026-11-28 loop 10 (cloud, ~40 min) — No owner activity since loop 9: decisions T-3.0.1 / T-3.1.1 / T-6.1.2 / T-6.3.1 / T-2.4.3-token-reach still have an empty `APPROVED:`; `main` unchanged (abf75d2); Supabase still unreachable (000, F-1). Epic 6 is still blocked, so the loop took the independent fixes. Built #33 (F-15 shared in-flight renewal, stacked on #32): the new unit test fails without the fix; with it, unit 35/35, E2E 75/75 and CI green. Built #34 (F-16 exact permission assert, base `main`): drift probes rejected, E2E green, CI green. A fresh verifier passed #33 (3 race probes) and #12 (runtime boundary check via `next start`), and evidence comments were posted on both. #34 is left NEEDS-REVIEW. No plan boxes ticked (no plan task moved to VERIFIED). Phase 5 sweep skipped (no logged-in browser, dashboard needs Supabase).
- 2026-11-28 loop 11 (cloud, ~15 min) — No owner activity since loop 10: all five decision files still have an empty `APPROVED:`; `main` unchanged (abf75d2); Supabase still proxy 403 (F-1). Fresh verifier PASS on #34 (typecheck, prettier, build, 9 drift probes, unit 12/12, E2E 37/37) and an evidence comment posted. Built #35 (base #34): the assert now also refuses `optional_permissions` and `optional_host_permissions` (build ok, 5 probes as expected, CI quality + e2e green); NEEDS-REVIEW. No plan boxes ticked (T-7.3.2 is the release itself, still PENDING). Epic 6 still blocked on decisions T-6.1.2 / T-6.3.1.
- 2026-11-28 loop 12 (cloud, ~20 min) — No owner activity since loop 11: all five decision files still have an empty `APPROVED:`; `main` unchanged (abf75d2); no new PR comments; Supabase still proxy 403 (F-1). Fresh verifier PASS on #35 (typecheck 2/2, prettier, build, 13 drift probes, unit 12/12, E2E 37/37); evidence comment posted. Built #36 (base #35): the manifest assert prints each failed check instead of exiting silently (7 probes, build ok, unit 12/12, E2E 37/37; CI quality + e2e green); NEEDS-REVIEW. No plan boxes ticked (T-7.3.2 is the release itself, still PENDING). Epic 6 still blocked on decisions T-6.1.2 / T-6.3.1.
- 2026-11-28 loop 13 (cloud, ~10 min) — No owner activity since loop 12: all five decision files still have an empty `APPROVED:`; `main` unchanged (abf75d2); no new PR comments. Fresh verifier PASS on #36 (typecheck 2/2, prettier, build, 17 drift probes, unit 12/12, E2E 37/37); evidence comment posted; one cosmetic nit recorded under F-16. No plan boxes ticked (T-7.3.2 is the release itself, still PENDING). Epic 6 still blocked on decisions T-6.1.2 / T-6.3.1; no cloud-actionable review work remains.
- 2026-11-28 loop 14 (cloud, ~10 min) — No owner activity since loop 13: all five decision files still have an empty `APPROVED:`; `main` unchanged (abf75d2); no new PR comments. Fixed the F-16 nit on #36 (1e7da52): non-numeric `minimum_chrome_version` → named failure, invalid JSON → "is not valid JSON" (4 probes as expected; extension build + assert ok, prettier, tsc green; E2E not rerun, shell-only change, CI covers it). Left NEEDS-REVIEW for a fresh verifier. Epic 6 still blocked on decisions T-6.1.2 / T-6.3.1. No plan boxes ticked.
- 2026-11-28 loop 15 (cloud, ~95 min) — The owner opened Epic 6 Story 6.1 as drafts #37–#39 (T-6.1.2 / T-6.1.3 / T-6.1.4), stacked on #32 and building decision T-6.1.2 option A. All decision files are still blank; `main` unchanged (abf75d2).
  - Fresh verifier at #39: typecheck, prettier and build pass; unit 38/38, E2E 86/86. It found F-17 (high, reproduced: a save after sign-out writes the library and first-save flag back), F-18 (medium, two session managers) and F-19 (low).
  - #36's 1e7da52 PASS (F-16 closed). T-6.1.4 → VERIFIED, boxes ticked.
  - Built three stacked drafts: #40 (F-17 fix + unsynced `fetchedAt: 0`; new checks fail without the fix), #41 (T-6.3.4 offline save disabled, save-prompt 21/21), #42 (T-6.2.1 edit push via worker PATCH relay + `replaceCachedPrompt`; unit 44/44, E2E 96/96).
  - Evidence comment posted on #37. A fresh verifier on #40–#42 was dispatched (result below).
  - Second verifier: #40 PASS, #41 PASS (T-6.1.2, T-6.1.3, T-6.3.4 → VERIFIED; boxes ticked, plus T-5.2.4 box 2). #42 had 1 medium and 2 low findings, fixed in 3f15356 (unit 46/46, E2E 96/96) and left NEEDS-REVIEW. CI green on #40, #41 and #42 (e315cb5). Evidence comments posted on #37, #40, #41 and #42.
- 2026-11-28 loop 16 (cloud, ~65 min of work plus a usage-limit pause; ran in parallel with loop 17) — No owner decisions; `main` unchanged.
  - #42: fresh verifier PASS at 3f15356 (5 sign-out probes); 1 low fixed in 010deec, re-verified PASS. T-6.2.1 → VERIFIED, boxes ticked, evidence comment.
  - Built T-6.2.2 as #43 (edit/delete in the picker + inline server validation errors; unit 51/51, E2E 112/112). Verifier: all boxes met, 11 race probes; 1 medium (PATCH 404 left the prompt cached with Save enabled) fixed in e8264aa, re-verified PASS. T-6.2.2 → VERIFIED, boxes ticked, evidence comment.
  - Built T-6.3.3 as #44 (merged #43's fix in; auto mode refused the force-push after a rebase). Verifier 1: 1 medium (unmapped 4xx → "couldn't reach" + Retry loop) + 4 low → abe34a0. Verifier 2: product fixes PASS; flaky checks, unreadable 2xx save reply offering Retry (duplicate risk), 429/408 blocked → 09a7884 (unit 53/53, E2E 129/129 twice, CI green). The third verifier stopped on the usage limit and was resumed after the reset (result below).
  - Built F-19 as #46 (base #44; two real product bugs fixed, see Open findings).
  - Resumed third verifier after the limit reset: #44 PASS at 09a7884 → T-6.3.3 VERIFIED, boxes ticked, evidence comment. #46 left NEEDS-REVIEW.
- 2026-11-28 loop 17 (cloud) — No owner activity: all decision files are still blank and `main` is unchanged (abf75d2). Supabase is still unreachable (000, F-1).
  - Dispatched a fresh verifier on #44 at abe34a0 (loop 16 later pushed 09a7884). It stopped on a usage rate limit before reporting, so T-6.3.3 stays NEEDS-REVIEW.
  - Built T-6.2.3 as draft #45 (base #43). It extends the real-backend `e2e/web-link/auth-link.mjs` journey: dashboard create → refresh → picker edit visible on the dashboard → dashboard edit visible in the picker after refresh → picker delete, with a cache-vs-`GET /api/prompts/:id` agreement check after each step. Prettier and `node --check` pass and CI is green; the journey itself was not run (F-1), so T-6.2.3 is NEEDS-SUPABASE.
  - F-19 scoped (see Next loop). No plan boxes ticked.
  - A worker restart cost about 3h of wall time; the loop ran over budget.
- 2026-11-28 loop 17b (cloud, ~45 min; a second scheduled run alongside loops 16/17, which kept pushing during it) — `main` unchanged; Supabase still proxy 403 (F-1).
  - Fresh verifier 3 on #44 at 09a7884: product PASS (direct client probes 408/429/5xx/409/403/404/unreadable 2xx), but the prompt-picker E2E threw "Node is detached" in 1 of 3 full runs, and 408 was unpinned. Fixed in test-only 0a6ff58 (`clickWhenAttached`, 408 assertion; E2E 129/129 ×4). Fresh verifier 4 at 0a6ff58: PASS (E2E 129/129 ×3; the 408 mutation is caught). Evidence comment on #44. New lows F-20 and F-21.
  - Fresh static review of #45 at 823f8fa: 2 blocking journey bugs and 3 lows, all fixed in 837c5aa. Evidence comment on #45. T-6.2.3 stays NEEDS-SUPABASE.
  - Built F-19 as #47 before seeing #46 (opened by the parallel loop at the same time); overlap recorded in Next loop item 4 and on #47.
- 2026-11-28 loop 18 (cloud, ~70 min) — No owner activity: all decision files are still blank, `main` is unchanged (abf75d2), and no new PR comments. Supabase is still unreachable (F-1, not re-probed).
  - Settled the F-19 overlap: kept #47 and ported #46's inline 422 and its flag-wipe check (330a531).
  - Fresh verifier round 1 found a medium: an outside click or chip click mid-save let the user send a duplicate save. Fixed in 8420c60. Round 2 found the same through a composer click. Fixed in f3e5879. Round 3 PASS: unit 53/53, E2E 140/140, probe 7/7, mutation probes catch each guard.
  - Evidence comment on #47; superseded note on #46. F-19 → VERIFIED.
  - Built F-20 as draft #48 (base #44): a `busy` kind for 408/429. Unit 53/53, E2E 130/130. NEEDS-REVIEW.
  - No plan boxes ticked (no plan task changed state). Phase 5 sweep skipped (no logged-in browser; the dashboard needs Supabase).
- 2026-11-29 loop 19 (cloud, ~30 min) — No owner activity: all decision files are still blank, `main` is unchanged (abf75d2), and no new human PR comments. Supabase not re-probed (F-1).
  - Fresh verifier on #48 at ef222a9: PASS (unit 53/53, E2E 130/130 ×2, 408/429 mutations caught). Evidence comment posted. It flagged two residual "Couldn't reach" copy gaps for 408/429: token renewal and library snapshot.
  - Built #49 (base #48): auth `busy` kind; session-manager keeps credentials on any transient failure. Fresh verifier PASS at e90f080 (unit 55/55, E2E 130/130, 5/6 probes caught). The surviving probe (plain 429) was closed by test-only e61ed84, and the probe now fails as expected. CI green. Evidence comment posted.
  - Built #50 (base #49): library snapshot 408/429 → busy. Fresh verifier PASS at fa7885e (unit 56/56, E2E 130/130, 5/5 probes caught). CI green. Evidence comment posted.
  - F-20 → VERIFIED. No plan boxes ticked (T-6.3.3 was already VERIFIED). Phase 5 sweep skipped (no logged-in browser; the dashboard needs Supabase). No cloud-actionable build work remains (Next loop item 9).
