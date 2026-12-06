## Objective

Verify that a feature works correctly in the actual Chrome browser environment.

Use Chrome DevTools MCP as the primary verification interface.

**Core rule: Never assume a feature works. Observe and verify it directly.**

## Verification Workflow

### 1. Connect to Chrome

- Connect through Chrome DevTools MCP.
- Identify the active tab or navigate to the target URL.
- Confirm the page has loaded.
- Capture the initial page state.

If Chrome DevTools MCP is unavailable, report `BLOCKED`. Do not substitute documentation or simulated results.

### 2. Inspect the live application

Use available MCP tools to inspect:

- DOM structure and visible elements.
- Computed styles, dimensions, and positioning.
- JavaScript runtime state.
- Browser console and exceptions.
- Network requests and responses.
- Extension runtime contexts, where accessible.

Use live browser observations, not source-code assumptions.

### 3. Perform manual interactions

Interact with the actual application using MCP tools.

Examples:

- Click buttons and toggles.
- Type into input fields.
- Focus and blur elements.
- Open and close menus.
- Navigate between pages.
- Resize the viewport.
- Reload the page.

After every interaction, inspect the resulting state.

### 4. Validate actual behavior

For each feature, follow:

```text
Observe initial state
        ↓
Perform browser interaction
        ↓
Inspect DOM and runtime
        ↓
Inspect console/network if relevant
        ↓
Compare expected vs actual behavior
        ↓
Record PASS / FAIL / BLOCKED
```

Do not mark a test as passed solely because an interaction completed without errors.

### 5. Verify Chrome extensions

When testing an extension, inspect the relevant contexts:

**Popup UI**
- Toggle functionality.
- Status indicators.
- Layout and alignment.
- State transitions.
- Persistence after reopening.

**Content scripts**
- Injection on supported websites.
- DOM and Shadow DOM behavior.
- UI visibility and positioning.
- Cleanup when disabled.

**Message Passing API**
- Inspect supported `chrome.runtime.sendMessage` and `chrome.tabs.sendMessage` flows.
- Verify actual responses and observable state changes.
- Execute messaging probes only from authorized extension contexts.
- Do not invent message handlers or bypass Chrome's security boundaries.

**Background service worker**
- Runtime availability.
- Relevant errors.
- Messaging behavior.
- State recovery after worker suspension.

If a context cannot be accessed, mark that check `BLOCKED`.

### 6. Verify visual behavior

Inspect the UI at relevant viewport sizes.

Check:

- Element alignment and spacing.
- Layout shifts.
- Animation and transition consistency.
- Visibility and overflow.
- Responsive behavior.

Use screenshots and computed DOM measurements as evidence.

### 7. Report verified results

Use this format:

```text
VERIFY-SITE REPORT

Target: <URL>
Browser: Chrome
Method: Chrome DevTools MCP

Checks:
[PASS] Feature A — Expected behavior observed
[FAIL] Feature B — Incorrect state after interaction
[BLOCKED] Feature C — Runtime context inaccessible

Evidence:
- Initial state
- Interaction performed
- Actual observed result
- Screenshot or runtime output when available

Console errors: <observed errors>
Network failures: <observed failures>

Overall: PASS / FAIL / BLOCKED
```

## Strict Rules

1. **Browser is the source of truth.** Do not use documentation, repository code, or previous E2E results as verification evidence.
2. **Always interact.** Static DOM inspection alone does not prove interactive functionality.
3. **Verify after each action.** Check the resulting UI and runtime state.
4. **Never fabricate evidence.** Report only observations returned by MCP tools.
5. **Do not silently substitute tools.** If Chrome DevTools MCP is unavailable, explicitly report the limitation.

## Completion Criteria

A verification is successful only when the required behaviors have been exercised and their expected outcomes observed in Chrome.

If any required check fails, report `FAIL`.

If a required check cannot be performed, report `BLOCKED`.

Never claim successful verification based on assumptions.
