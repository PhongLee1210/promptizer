"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PASSWORD_MISMATCH_MESSAGE } from "@promptizer/shared";
import type { AuthErrorBody, AuthSession } from "@promptizer/shared";
import { safeDestination, signInUrlFor } from "@/lib/safe-redirect";
import { changePassword, registerAccount, signInWithPassword } from "@/lib/server/accounts";
import type { Failure } from "@/lib/server/outcome";
import { requireSignedInUser } from "@/lib/server/page-session";
import { sendsCookiesOverHttpsOnly, sessionCookiesOf } from "@/lib/server/session-cookies";
import { validateChangePassword, validateRegistration, validateSignIn } from "@/lib/server/validation";

export interface AuthFormState {
  values: Partial<Record<string, string>>;
  fieldErrors: Partial<Record<string, string>>;
  formError?: string;
  notice?: string;
}

const CHANGE_PASSWORD_PATH = "/account/password";
const VALUES_SAFE_TO_SEND_BACK = ["email", "name"];

function readSubmission(formData: FormData): Record<string, string> {
  const submission: Record<string, string> = {};
  formData.forEach((value, name) => {
    if (typeof value === "string") {
      submission[name] = value;
    }
  });
  return submission;
}

function valuesSafeToSendBack(submission: Record<string, string>): AuthFormState["values"] {
  return Object.fromEntries(VALUES_SAFE_TO_SEND_BACK.map((name) => [name, submission[name]]));
}

function failedState(failure: Failure, submission: Record<string, string>): AuthFormState {
  const { fields, message } = failure.body as AuthErrorBody;
  return {
    values: valuesSafeToSendBack(submission),
    fieldErrors: fields ?? {},
    formError: fields ? undefined : message,
  };
}

async function storeSession(session: AuthSession): Promise<void> {
  const cookieStore = await cookies();
  for (const { name, value, maxAgeSeconds, path } of sessionCookiesOf(session)) {
    cookieStore.set(name, value, {
      path,
      maxAge: maxAgeSeconds,
      httpOnly: true,
      sameSite: "lax",
      secure: sendsCookiesOverHttpsOnly(),
    });
  }
}

export async function signIn(destination: string, _previous: AuthFormState, formData: FormData) {
  const submission = readSubmission(formData);
  const input = validateSignIn(submission);
  const outcome = input.ok ? await signInWithPassword(input.value) : input;
  if (!outcome.ok) {
    return failedState(outcome.failure, submission);
  }
  await storeSession(outcome.value);
  redirect(safeDestination(destination));
}

export async function register(_previous: AuthFormState, formData: FormData) {
  const submission = readSubmission(formData);
  const input = validateRegistration(submission);
  const outcome = input.ok ? await registerAccount(input.value) : input;
  if (!outcome.ok) {
    return failedState(outcome.failure, submission);
  }
  await storeSession(outcome.value);
  redirect("/");
}

export async function changeOwnPassword(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const user = await requireSignedInUser(CHANGE_PASSWORD_PATH);
  const submission = readSubmission(formData);
  if (submission.confirmPassword !== submission.newPassword) {
    return { values: {}, fieldErrors: { confirmPassword: PASSWORD_MISMATCH_MESSAGE } };
  }
  const input = validateChangePassword(submission);
  const outcome = input.ok ? await changePassword(user, input.value) : input;
  if (!outcome.ok) {
    if (outcome.failure.body.code === "unauthenticated") {
      redirect(signInUrlFor(CHANGE_PASSWORD_PATH));
    }
    return failedState(outcome.failure, submission);
  }
  await storeSession(outcome.value);
  return { values: {}, fieldErrors: {}, notice: "Your password has been changed." };
}
