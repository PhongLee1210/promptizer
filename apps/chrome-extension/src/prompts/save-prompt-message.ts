import type { Prompt, PromptFieldErrors } from "@promptizer/shared";

export const SAVE_PROMPT_MESSAGE_TYPE = "promptizer:save-prompt";
export const UPDATE_PROMPT_MESSAGE_TYPE = "promptizer:update-prompt";
export const DELETE_PROMPT_MESSAGE_TYPE = "promptizer:delete-prompt";

export interface SavePromptMessage {
  type: typeof SAVE_PROMPT_MESSAGE_TYPE;
  draft: { title: string; text: string };
}

export interface PromptEdit {
  title?: string;
  text?: string;
  baseUpdatedAt?: string;
}

export interface UpdatePromptMessage {
  type: typeof UPDATE_PROMPT_MESSAGE_TYPE;
  id: string;
  changes: PromptEdit;
}

export interface DeletePromptMessage {
  type: typeof DELETE_PROMPT_MESSAGE_TYPE;
  id: string;
}

export type PromptWriteFailure =
  | { ok: false; kind: "unauthenticated" | "retryable" | "busy" | "not_found" | "rejected"; message: string }
  | { ok: false; kind: "validation"; message: string; fields: PromptFieldErrors }
  | { ok: false; kind: "conflict"; message: string; current: Prompt };

export type PromptWriteResponse = { ok: true; prompt: Prompt } | PromptWriteFailure;

export type PromptDeleteResponse = { ok: true } | PromptWriteFailure;

function hasMessageType(value: unknown, type: string): boolean {
  return typeof value === "object" && value !== null && (value as { type?: unknown }).type === type;
}

export function isSavePromptMessage(value: unknown): value is SavePromptMessage {
  return hasMessageType(value, SAVE_PROMPT_MESSAGE_TYPE);
}

const PROMPT_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

function isPromptId(value: unknown): value is string {
  return typeof value === "string" && PROMPT_ID_PATTERN.test(value);
}

function isPromptEdit(value: unknown): value is PromptEdit {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { title, text, baseUpdatedAt } = value as Record<string, unknown>;
  const fieldsAreValid =
    (title === undefined || typeof title === "string") &&
    (text === undefined || typeof text === "string") &&
    (baseUpdatedAt === undefined || typeof baseUpdatedAt === "string");
  return fieldsAreValid && (typeof title === "string" || typeof text === "string");
}

export function pickPromptEdit({ title, text, baseUpdatedAt }: PromptEdit): PromptEdit {
  return {
    ...(title !== undefined && { title }),
    ...(text !== undefined && { text }),
    ...(baseUpdatedAt !== undefined && { baseUpdatedAt }),
  };
}

export function isUpdatePromptMessage(value: unknown): value is UpdatePromptMessage {
  if (!hasMessageType(value, UPDATE_PROMPT_MESSAGE_TYPE)) {
    return false;
  }
  const { id, changes } = value as { id?: unknown; changes?: unknown };
  return isPromptId(id) && isPromptEdit(changes);
}

export function isDeletePromptMessage(value: unknown): value is DeletePromptMessage {
  return hasMessageType(value, DELETE_PROMPT_MESSAGE_TYPE) && isPromptId((value as { id?: unknown }).id);
}
