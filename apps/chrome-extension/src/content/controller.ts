import { API_ORIGIN } from "../account/api-origin";
import { hasStoredSession, onStoredSessionChanged } from "../account/session-store";
import { createLibraryCache } from "../library/library-cache.ts";
import { createBrowserSnapshotStore } from "../library/snapshot-store.ts";
import {
  clearFirstSaveNotice,
  hasShownFirstSaveNotice,
  markFirstSaveNoticeShown,
} from "../prompts/first-save-notice.ts";
import { performActionWithRealProviders } from "./action-router";
import { placePicker, placeRail, placeWindow } from "./anchor";
import { PromptizerChip } from "./chip";
import {
  currentResult,
  initialChipState,
  LIBRARY_ORIGIN,
  reduceChipState,
  UNDO_WINDOW_MS,
  type ChipEvent,
  type ChipState,
  type ChipView,
} from "./chip-state";
import { findVisibleComposer, getEditorText, isContentEditableElement, resolveEditableTarget } from "./editor-detector";
import {
  disableGlobally,
  isGloballyEnabled,
  onChipFeaturesChanged,
  onGlobalEnabledChanged,
  readChipFeatures,
} from "./global-enabled";
import { evictWarmSessions, prepareNano, prewarmNano, type NanoAvailability } from "./nano";
import { describeWriteFailure, OFFLINE_SAVE_MESSAGE, presentResult } from "./present-result";
import { PromptPicker } from "./prompt-picker";
import { ActionRail } from "./rail";
import { ResultWindow } from "./result-window";
import { SAMPLE_MESSY_PROMPT, startSiteIntro } from "./site-intro";
import type { SaveOutcome } from "./result-window";
import { pushPromptDelete, pushPromptEdit, requestSavePrompt } from "./save-prompt-request.ts";
import type { ActionId, ActionSource, RefineResult } from "./action-types";
import { writeEditorText } from "./write-editor";
import type { PromptDeleteResponse, PromptEdit, PromptWriteResponse } from "../prompts/save-prompt-message.ts";
import type { Prompt } from "@promptizer/shared";
import { CHIP_FEATURES, defaultChipFeatures, type ChipFeatures } from "../popup/state-types";

const FOCUS_OUT_GRACE_MS = 120;
const UNSYNCED_FETCHED_AT = 0;
const COPY_FLASH_MS = 1200;
const ALWAYS_SHOWN_RAIL_ITEM_COUNT = 2;
const MY_PROMPTS_URL = `${API_ORIGIN}/prompts`;

export interface ChipControllerOptions {
  performAction?: (action: ActionId, text: string) => Promise<RefineResult>;
  prepareModel?: (onProgress: (percent: number) => void) => Promise<NanoAvailability>;
  prewarm?: () => void;
  releaseWarmSessions?: () => void;
}

interface AppliedDraft {
  editor: HTMLElement;
  originalText: string;
}

interface AnchorEdges {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

function railItemCount(features: ChipFeatures, hasHistory: boolean, signedIn: boolean): number {
  const shownFeatureCount = CHIP_FEATURES.filter((feature) => features[feature]).length;
  return ALWAYS_SHOWN_RAIL_ITEM_COUNT + shownFeatureCount + Number(hasHistory) + Number(signedIn) * 2;
}

function sameChipFeatures(left: ChipFeatures, right: ChipFeatures): boolean {
  return CHIP_FEATURES.every((feature) => left[feature] === right[feature]);
}

export function startChipController(options: ChipControllerOptions = {}): () => void {
  const performAction = options.performAction ?? performActionWithRealProviders;
  const prepareModel = options.prepareModel ?? ((onProgress) => prepareNano({ onProgress }));
  const prewarm = options.prewarm ?? (() => void prewarmNano());
  const releaseWarmSessions = options.releaseWarmSessions ?? evictWarmSessions;

  let state: ChipState = initialChipState;
  let context: "chat" | "editor" = "chat";
  let globallyEnabled = true;
  let chipFeatures = defaultChipFeatures();
  let signedIn = false;
  let signedInChangeCount = 0;
  let focusedEditor: HTMLElement | null = null;
  let pendingEditor: HTMLElement | null = null;
  let appliedDraft: AppliedDraft | null = null;
  let generation = 0;
  let resultIdCounter = 0;
  let blurHandle: number | undefined;
  let undoHandle: number | undefined;
  let copyHandle: number | undefined;

  const rail = new ActionRail({
    onSelectLeaf: (action) => runAction(action, "text"),
    onToggleGroup: (group) => dispatch({ type: "group-toggled", group }),
    onRecentOpened: () => dispatch({ type: "recent-opened" }),
    onSavePromptOpened: () => openSavePrompt(),
    onMyPromptsOpened: () => openPicker(),
    onTurnOff: () => turnOff(),
  });
  const resultWindow = new ResultWindow({
    onStep: (direction) => dispatch({ type: "step", direction }),
    onDeleteCurrent: () => dispatch({ type: "delete-current" }),
    onEditStart: () => dispatch({ type: "edit-started" }),
    onEditDiscard: () => dispatch({ type: "edit-discarded" }),
    onEditSave: (text) => dispatch({ type: "edit-saved", text }),
    onTweakToggle: () => dispatch({ type: "tweak-toggled" }),
    onRunTweak: (action) => runAction(action, "result"),
    onRegenerate: () => regenerate(),
    onCopy: () => copySuggestion(),
    onReplace: () => applySuggestion(),
    onRetry: () => retry(),
    onClose: () => closeWindow(),
    onSaveCancel: () => closeWindow(),
    onSaveConfirm: (title) => confirmSavePrompt(title),
  });
  const picker = new PromptPicker({
    onPick: (prompt) => insertPrompt(prompt.title, prompt.text),
    onOpenDashboard: () => openDashboard(),
    onClose: () => closeWindow(),
    onSaveEdit: (id, changes) => saveLibraryEdit(id, changes),
    onDelete: (id) => deleteLibraryPrompt(id),
  });
  const chip = new PromptizerChip(
    () => dispatch({ type: "chip-clicked" }),
    () => handleEscape(),
    () => undoReplace(),
  );
  chip.attachRail(rail.node());
  chip.attachWindow(resultWindow.node());
  chip.attachWindow(picker.node());
  chip.mount();

  const resizeObserver = new ResizeObserver(() => updatePosition());

  let trackFrame: number | undefined;
  let trackedEdges: AnchorEdges | undefined;

  function startTracking(): void {
    if (trackFrame === undefined && chip.isVisible()) {
      trackFrame = requestAnimationFrame(trackPosition);
    }
  }

  function trackPosition(): void {
    trackFrame = undefined;
    if (!chip.isVisible()) {
      trackedEdges = undefined;
      return;
    }
    const anchor = anchorEditor();
    if (anchor === null || !document.contains(anchor)) {
      trackedEdges = undefined;
      return;
    }
    const rect = anchor.getBoundingClientRect();
    if (
      trackedEdges === undefined ||
      trackedEdges.top !== rect.top ||
      trackedEdges.right !== rect.right ||
      trackedEdges.bottom !== rect.bottom ||
      trackedEdges.left !== rect.left
    ) {
      trackedEdges = { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left };
      updatePosition();
    }
    startTracking();
  }

  function anchorEditor(): HTMLElement | null {
    return pendingEditor ?? focusedEditor;
  }

  function dispatch(event: ChipEvent): void {
    const next = reduceChipState(state, event);
    if (next === state) {
      return;
    }
    const prevView = state.view;
    state = next;
    if (state.view.kind === "closed" && prevView.kind !== "loading" && prevView.kind !== "preparing") {
      releasePendingEditor();
    }
    render();
    focusAfterTransition(prevView, event);
  }

  function focusAfterTransition(prevView: ChipView, event: ChipEvent): void {
    if (state.view.kind === "rail" && prevView.kind === "closed") {
      rail.focusFirstItem();
      return;
    }
    if (state.view.kind === "picker") {
      picker.focusSearch();
      return;
    }
    if (state.view.kind === "saving") {
      resultWindow.focusTitle();
      return;
    }
    if (state.view.kind === "result" && (event.type === "outcome-arrived" || event.type === "prompt-picked")) {
      resultWindow.focusPrimary();
      return;
    }
    if (state.view.kind === "error") {
      resultWindow.focusRetry();
    }
  }

  function render(): void {
    chip.setExpanded(state.view.kind !== "closed");
    chip.setLoading(state.view.kind === "loading" || state.view.kind === "preparing");
    chip.setProgress(state.view.kind === "preparing" ? state.view.percent : null);
    chip.setUndoVisible(state.replaced);
    rail.render({
      view: state.view,
      context,
      features: chipFeatures,
      hasHistory: state.results.length > 0,
      signedIn,
      online: navigator.onLine,
    });
    resultWindow.render(state, chipFeatures);
    picker.render(state.view.kind === "picker");
    updatePosition();
  }

  function updatePosition(): void {
    const anchor = anchorEditor();
    const space = chip.placementSpace();
    if (anchor !== null && document.contains(anchor)) {
      chip.positionInsideEditor(anchor, space);
    }
    if (state.view.kind === "rail") {
      chip.applyPanelPlacement(
        rail.node(),
        placeRail(chip.anchorRect(), railItemCount(chipFeatures, state.results.length > 0, signedIn), space),
      );
    } else if (state.view.kind === "picker") {
      chip.applyPanelPlacement(picker.node(), placePicker(chip.anchorRect(), space));
    } else if (state.view.kind !== "closed") {
      chip.applyPanelPlacement(resultWindow.node(), placeWindow(chip.anchorRect(), space));
    }
  }

  function handleEscape(): void {
    if (state.view.kind === "editing") {
      dispatch({ type: "edit-discarded" });
      return;
    }
    if (state.view.kind === "picker" && picker.handleEscape()) {
      return;
    }
    if (state.view.kind === "rail" && state.view.openGroup !== null) {
      dispatch({ type: "group-toggled", group: state.view.openGroup });
      return;
    }
    if (state.view.kind === "loading" || state.view.kind === "preparing") {
      generation += 1;
      dispatch({ type: "run-cancelled" });
      chip.focusTrigger();
      return;
    }
    dispatch({ type: "dismissed" });
    chip.focusTrigger();
  }

  function closeWindow(): void {
    if (state.view.kind === "loading" || state.view.kind === "preparing") {
      generation += 1;
      dispatch({ type: "run-cancelled" });
    } else {
      dispatch({ type: "dismissed" });
    }
    chip.focusTrigger();
  }

  function clearUndoWindow(): void {
    if (undoHandle !== undefined) {
      window.clearTimeout(undoHandle);
      undoHandle = undefined;
    }
    appliedDraft = null;
  }

  function releasePendingEditor(): void {
    const editor = pendingEditor;
    pendingEditor = null;
    if (editor !== null) {
      stopObserving(editor);
    }
  }

  function clearPendingWork(): void {
    generation += 1;
    releasePendingEditor();
  }

  function stopObserving(editor: HTMLElement): void {
    if (editor !== focusedEditor && editor !== pendingEditor) {
      resizeObserver.unobserve(editor);
    }
  }

  function showChip(): void {
    if (!globallyEnabled || focusedEditor === null || !document.contains(focusedEditor)) {
      chip.hide();
      return;
    }
    chip.show();
    updatePosition();
    startTracking();
  }

  function turnOff(): void {
    globallyEnabled = false;
    clearPendingWork();
    dispatch({ type: "dismissed" });
    chip.hide();
    void disableGlobally();
  }

  function openDashboard(): void {
    window.open(MY_PROMPTS_URL, "_blank", "noopener");
    dispatch({ type: "dismissed" });
    chip.focusTrigger();
  }

  function openPicker(): void {
    generation += 1;
    dispatch({ type: "picker-opened" });
  }

  function openSavePrompt(): void {
    const editor = anchorEditor();
    if (editor === null || !navigator.onLine) {
      return;
    }
    const draft = getEditorText(editor).trim();
    generation += 1;
    dispatch({ type: "save-opened", draft });
  }

  async function confirmSavePrompt(title: string): Promise<SaveOutcome> {
    if (state.view.kind !== "saving") {
      return { ok: false, message: "Something went wrong. Please try again.", recovery: "blocked" };
    }
    if (!navigator.onLine) {
      return { ok: false, message: OFFLINE_SAVE_MESSAGE, recovery: "retry" };
    }
    const signedInChangeCountAtRequest = signedInChangeCount;
    const result = await requestSavePrompt({ title, text: state.view.draft });
    if (!result.ok) {
      return { ok: false, ...describeWriteFailure(result, navigator.onLine) };
    }
    const showFirstSaveNotice = await keepSavedPromptLocally(result.prompt, signedInChangeCountAtRequest);
    return { ok: true, showFirstSaveNotice };
  }

  async function saveLibraryEdit(id: string, changes: PromptEdit): Promise<PromptWriteResponse> {
    if (!navigator.onLine) {
      return { ok: false, kind: "retryable", message: OFFLINE_SAVE_MESSAGE };
    }
    const signedInChangeCountAtRequest = signedInChangeCount;
    return pushPromptEdit(id, changes, () => isSameAccountSignedIn(signedInChangeCountAtRequest));
  }

  async function deleteLibraryPrompt(id: string): Promise<PromptDeleteResponse> {
    if (!navigator.onLine) {
      return { ok: false, kind: "retryable", message: OFFLINE_SAVE_MESSAGE };
    }
    const signedInChangeCountAtRequest = signedInChangeCount;
    return pushPromptDelete(id, () => isSameAccountSignedIn(signedInChangeCountAtRequest));
  }

  async function isSameAccountSignedIn(signedInChangeCountAtRequest: number): Promise<boolean> {
    return signedInChangeCount === signedInChangeCountAtRequest && (await hasStoredSession());
  }

  async function keepSavedPromptLocally(prompt: Prompt, signedInChangeCountAtRequest: number): Promise<boolean> {
    if (!(await isSameAccountSignedIn(signedInChangeCountAtRequest))) {
      return false;
    }
    const cache = createLibraryCache(createBrowserSnapshotStore());
    const current = await cache.read();
    await cache.save({
      prompts: [prompt, ...current.prompts],
      packs: current.packs,
      fetchedAt: current.fetchedAt ?? UNSYNCED_FETCHED_AT,
    });
    const showFirstSaveNotice = !(await hasShownFirstSaveNotice());
    if (showFirstSaveNotice) {
      await markFirstSaveNoticeShown();
    }
    if (!(await isSameAccountSignedIn(signedInChangeCountAtRequest))) {
      await Promise.all([cache.clear(), clearFirstSaveNotice()]);
      return false;
    }
    return showFirstSaveNotice;
  }

  function countSignedInChange(nextSignedIn: boolean): void {
    signedInChangeCount += 1;
    setSignedIn(nextSignedIn);
  }

  function handleConnectivityChange(): void {
    rail.syncSavePromptAvailability(navigator.onLine);
    resultWindow.syncSaveAvailability(navigator.onLine);
  }

  function setSignedIn(nextSignedIn: boolean): void {
    if (signedIn === nextSignedIn) {
      return;
    }
    signedIn = nextSignedIn;
    if (!signedIn && state.view.kind === "picker") {
      dispatch({ type: "dismissed" });
      return;
    }
    render();
  }

  function setChipFeatures(nextFeatures: ChipFeatures): void {
    if (sameChipFeatures(chipFeatures, nextFeatures)) {
      return;
    }
    chipFeatures = nextFeatures;
    render();
  }

  function setGloballyEnabled(enabled: boolean): void {
    if (globallyEnabled === enabled) {
      return;
    }
    globallyEnabled = enabled;
    if (!enabled) {
      stopSiteIntro();
      clearPendingWork();
      dispatch({ type: "dismissed" });
      chip.hide();
    } else {
      showChip();
    }
  }

  function runAction(action: ActionId, source: ActionSource): void {
    const editor = anchorEditor();
    if (editor === null) {
      return;
    }
    const text = source === "text" ? getEditorText(editor).trim() : (currentResult(state)?.text ?? "");
    dispatch({ type: "action-selected", action, source, hasText: text.length > 0 });
    if (text.length === 0) {
      chip.show();
      updatePosition();
      startTracking();
      return;
    }

    const myGeneration = ++generation;
    pendingEditor = editor;
    resizeObserver.observe(editor);
    chip.show();
    updatePosition();
    startTracking();

    void runUntilAnswered(action, text, myGeneration).then((result) => {
      if (myGeneration !== generation) {
        return;
      }
      if (!document.contains(editor)) {
        clearPendingWork();
        dispatch({ type: "editor-left" });
        showChip();
        return;
      }
      const outcome = presentResult({ action, result, originalText: text });
      dispatch({ type: "outcome-arrived", id: String(++resultIdCounter), action, source, outcome });
    });
  }

  // A missing on-device model is recoverable: download it, reporting progress on the chip, then
  // answer the request that exposed the gap.
  async function runUntilAnswered(action: ActionId, text: string, myGeneration: number): Promise<RefineResult> {
    const first = await performAction(action, text);
    if (first.reason !== "not-configured" || myGeneration !== generation) {
      return first;
    }
    const readiness = await prepareModel((percent) => {
      if (myGeneration === generation) {
        dispatch({ type: "prepare-progress", percent });
      }
    });
    if (readiness !== "available" || myGeneration !== generation) {
      return first;
    }
    return performAction(action, text);
  }

  function tryOnComposer(): void {
    const editor = focusedEditor !== null && document.contains(focusedEditor) ? focusedEditor : findVisibleComposer();
    if (editor === null || !globallyEnabled) {
      return;
    }
    editor.focus();
    if (focusedEditor !== editor) {
      activateEditor(editor);
    }
    if (getEditorText(editor).trim().length === 0) {
      writeEditorText(editor, SAMPLE_MESSY_PROMPT);
    }
    runAction("refine", "text");
  }

  function insertPrompt(title: string, text: string): void {
    const editor = anchorEditor();
    if (editor === null || !document.contains(editor)) {
      closeWindow();
      return;
    }
    generation += 1;
    pendingEditor = editor;
    resizeObserver.observe(editor);
    dispatch({ type: "prompt-picked", id: String(++resultIdCounter), title, text });
  }

  function regenerate(): void {
    const entry = currentResult(state);
    if (entry === null || entry.action === LIBRARY_ORIGIN) {
      return;
    }
    runAction(entry.action, "text");
  }

  function retry(): void {
    if (state.view.kind !== "error") {
      return;
    }
    runAction(state.view.action, state.view.source);
  }

  function applySuggestion(): void {
    const editor = anchorEditor();
    const entry = currentResult(state);
    if (editor === null || entry === null || !document.contains(editor)) {
      return;
    }
    clearUndoWindow();
    appliedDraft = { editor, originalText: getEditorText(editor) };
    writeEditorText(editor, entry.text);
    dispatch({ type: "replaced" });
    dispatch({ type: "dismissed" });
    chip.focusTrigger();
    undoHandle = window.setTimeout(() => {
      undoHandle = undefined;
      appliedDraft = null;
      dispatch({ type: "undo-expired" });
    }, UNDO_WINDOW_MS);
  }

  function undoReplace(): void {
    const draft = appliedDraft;
    if (draft === null || !document.contains(draft.editor)) {
      return;
    }
    writeEditorText(draft.editor, draft.originalText);
    clearUndoWindow();
    dispatch({ type: "undone" });
  }

  function copySuggestion(): void {
    const entry = currentResult(state);
    if (entry === null) {
      return;
    }
    void navigator.clipboard?.writeText(entry.text).catch(() => undefined);
    dispatch({ type: "copy-requested" });
    if (copyHandle !== undefined) {
      window.clearTimeout(copyHandle);
    }
    copyHandle = window.setTimeout(() => {
      copyHandle = undefined;
      dispatch({ type: "copy-reset" });
    }, COPY_FLASH_MS);
  }

  function activateEditor(target: HTMLElement): void {
    const previous = focusedEditor;
    focusedEditor = target;
    context = isContentEditableElement(target) ? "chat" : "editor";
    prewarm();
    resizeObserver.observe(target);
    if (previous !== null && previous !== target) {
      stopObserving(previous);
    }
    if (pendingEditor !== null) {
      return;
    }
    generation += 1;
    clearUndoWindow();
    dispatch({ type: "editor-left" });
    showChip();
  }

  function handleFocusIn(event: FocusEvent): void {
    const target = resolveEditableTarget(event.target);
    if (target === null) {
      return;
    }
    if (blurHandle !== undefined) {
      window.clearTimeout(blurHandle);
      blurHandle = undefined;
    }
    activateEditor(target);
  }

  function handleFocusOut(event: FocusEvent): void {
    const editor = focusedEditor;
    if (editor === null || event.target !== editor) {
      return;
    }
    if (blurHandle !== undefined) {
      window.clearTimeout(blurHandle);
    }
    blurHandle = window.setTimeout(() => {
      blurHandle = undefined;
      if (document.activeElement === editor || state.view.kind !== "closed") {
        return;
      }
      focusedEditor = null;
      stopObserving(editor);
      if (pendingEditor === null) {
        chip.hide();
      } else {
        updatePosition();
      }
    }, FOCUS_OUT_GRACE_MS);
  }

  function handleDocumentClick(event: MouseEvent): void {
    if (state.view.kind === "closed" || state.view.kind === "loading" || state.view.kind === "preparing") {
      return;
    }
    if (!chip.containsEventTarget(event)) {
      dispatch({ type: "dismissed" });
    }
  }

  function handleScrollOrResize(): void {
    updatePosition();
  }

  const mutationObserver = new MutationObserver(() => {
    const pendingRemoved = pendingEditor !== null && !document.contains(pendingEditor);
    const focusedRemoved = focusedEditor !== null && !document.contains(focusedEditor);
    if (!pendingRemoved && !focusedRemoved) {
      return;
    }
    if (pendingRemoved) {
      clearPendingWork();
    }
    if (focusedRemoved) {
      const editor = focusedEditor as HTMLElement;
      focusedEditor = null;
      stopObserving(editor);
      const replacement = resolveEditableTarget(document.activeElement);
      if (replacement !== null && document.contains(replacement)) {
        activateEditor(replacement);
        return;
      }
    }
    if (pendingEditor === null) {
      dispatch({ type: "editor-left" });
      showChip();
    }
  });
  mutationObserver.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("focusin", handleFocusIn, true);
  document.addEventListener("focusout", handleFocusOut, true);
  document.addEventListener("click", handleDocumentClick, true);
  document.addEventListener("scroll", handleScrollOrResize, true);
  window.addEventListener("resize", handleScrollOrResize);
  const visualViewport = window.visualViewport;
  if (visualViewport !== null) {
    visualViewport.addEventListener("resize", handleScrollOrResize);
    visualViewport.addEventListener("scroll", handleScrollOrResize);
  }
  window.addEventListener("online", handleConnectivityChange);
  window.addEventListener("offline", handleConnectivityChange);

  render();

  const alreadyFocused = resolveEditableTarget(document.activeElement);
  if (alreadyFocused !== null) {
    activateEditor(alreadyFocused);
  }

  const stopSiteIntro = startSiteIntro({
    isEnabled: () => globallyEnabled,
    hasComposer: () => findVisibleComposer() !== null,
    onTry: tryOnComposer,
  });
  const unsubscribeGlobalEnabled = onGlobalEnabledChanged(setGloballyEnabled);
  void isGloballyEnabled().then(setGloballyEnabled);
  const unsubscribeChipFeatures = onChipFeaturesChanged(setChipFeatures);
  void readChipFeatures().then(setChipFeatures);
  const unsubscribeStoredSession = onStoredSessionChanged(countSignedInChange);
  void hasStoredSession().then(setSignedIn);

  return function stopChipController(): void {
    if (blurHandle !== undefined) {
      window.clearTimeout(blurHandle);
    }
    if (copyHandle !== undefined) {
      window.clearTimeout(copyHandle);
    }
    clearUndoWindow();
    unsubscribeGlobalEnabled();
    unsubscribeChipFeatures();
    unsubscribeStoredSession();
    stopSiteIntro();
    document.removeEventListener("focusin", handleFocusIn, true);
    document.removeEventListener("focusout", handleFocusOut, true);
    document.removeEventListener("click", handleDocumentClick, true);
    document.removeEventListener("scroll", handleScrollOrResize, true);
    window.removeEventListener("resize", handleScrollOrResize);
    const visualViewport = window.visualViewport;
    if (visualViewport !== null) {
      visualViewport.removeEventListener("resize", handleScrollOrResize);
      visualViewport.removeEventListener("scroll", handleScrollOrResize);
    }
    window.removeEventListener("online", handleConnectivityChange);
    window.removeEventListener("offline", handleConnectivityChange);
    if (trackFrame !== undefined) {
      cancelAnimationFrame(trackFrame);
    }
    mutationObserver.disconnect();
    resizeObserver.disconnect();
    releaseWarmSessions();
    chip.destroy();
  };
}
