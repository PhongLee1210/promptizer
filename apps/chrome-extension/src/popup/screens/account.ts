import { browser } from "wxt/browser";
import type { AuthUser } from "@promptizer/shared";
import { accountSession, API_ORIGIN } from "../../account/account-session";
import { banner, footerNote, headerSub, screenShell, setButtonBusy, surfaceButton } from "../components";
import { renderSyncStatus } from "./account-sync.ts";
import { el, iconEl } from "../dom";
import type { Dispatch } from "../types";

const SIGN_UP_URL = `${API_ORIGIN}/sign-up`;
const DASHBOARD_URL = API_ORIGIN;
const MISSING_CREDENTIALS_MESSAGE = "Enter your email and password.";
const PRIVACY_NOTE = "Only your sign-in details and the prompts you save leave this device.";

interface CredentialField {
  node: HTMLElement;
  input: HTMLInputElement;
}

function openInTab(url: string): void {
  void browser.tabs.create({ url });
}

function credentialField(id: string, label: string, type: string, autocomplete: string): CredentialField {
  const input = el("input", { id, type, class: "pz-input", autocomplete, required: "true" });
  const node = el("div", { class: "pz-field" }, [
    el("label", { class: "pz-field-label pz-caption", for: id }, [label]),
    input,
  ]);
  return { node, input };
}

function initialsOf(user: AuthUser): string {
  const source = user.name.trim().length > 0 ? user.name : user.email;
  const words = source.split(/[\s@._-]+/).filter((word) => word.length > 0);
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

function accountHero(options: { mark: HTMLElement; title: string; caption: string }): HTMLElement {
  return el("div", { class: "pz-account-hero" }, [
    options.mark,
    el("h2", { class: "pz-account-hero__title" }, [options.title]),
    el("p", { class: "pz-account-hero__caption" }, [options.caption]),
  ]);
}

function renderSignedOut(dispatch: Dispatch): HTMLElement[] {
  const errorHost = el("div", { class: "pz-account-error" });
  const email = credentialField("pz-account-email", "Email", "email", "username");
  const password = credentialField("pz-account-password", "Password", "password", "current-password");
  const submit = surfaceButton({ label: "Sign in", iconName: "arrow-right", tone: "brand", type: "submit" });
  const form = el("form", { class: "pz-account-form pz-raised-card", novalidate: "true" }, [
    email.node,
    password.node,
    errorHost,
    submit,
  ]);

  function showError(message: string): void {
    errorHost.replaceChildren(banner({ kind: "danger", text: message }));
  }

  for (const field of [email, password]) {
    field.input.addEventListener("input", () => {
      if (field.input.value.trim().length > 0) {
        field.input.setAttribute("aria-invalid", "false");
      }
    });
  }

  function markMissing(field: CredentialField): boolean {
    const missing = field.input.value.trim().length === 0;
    field.input.setAttribute("aria-invalid", String(missing));
    return missing;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const emailMissing = markMissing(email);
    const passwordMissing = markMissing(password);
    if (emailMissing || passwordMissing) {
      showError(MISSING_CREDENTIALS_MESSAGE);
      (emailMissing ? email : password).input.focus();
      return;
    }
    errorHost.replaceChildren();
    setButtonBusy(submit, true);
    const result = await accountSession.signIn(email.input.value.trim(), password.input.value);
    setButtonBusy(submit, false);
    if (result.ok) {
      dispatch.announce("Signed in");
      dispatch.rerender();
      return;
    }
    showError(result.error.message);
  });

  const createAccount = el("button", { class: "pz-account-link", type: "button" }, ["Create one"]);
  createAccount.addEventListener("click", () => openInTab(SIGN_UP_URL));

  return [
    accountHero({
      mark: el("span", { class: "pz-account-hero__badge", "aria-hidden": "true" }, [iconEl("account", 22)]),
      title: "Sign in",
      caption: "Use your Promptizer account to sync saved prompts.",
    }),
    form,
    el("p", { class: "pz-account-switch" }, ["No account? ", createAccount]),
    footerNote(PRIVACY_NOTE),
  ];
}

function renderSignedIn(dispatch: Dispatch, user: AuthUser): HTMLElement[] {
  return [
    accountHero({
      mark: el("span", { class: "pz-account-hero__avatar", "aria-hidden": "true" }, [initialsOf(user)]),
      title: user.name,
      caption: user.email,
    }),
    renderSyncStatus(),
    el("div", { class: "pz-account-actions" }, [
      surfaceButton({ label: "Open dashboard", iconName: "fwd", onClick: () => openInTab(DASHBOARD_URL) }),
      surfaceButton({
        label: "Sign out",
        iconName: "power",
        tone: "danger",
        onClick: async () => {
          await accountSession.signOut();
          dispatch.announce("Signed out");
          dispatch.rerender();
        },
      }),
    ]),
    footerNote(PRIVACY_NOTE),
  ];
}

export function renderAccountScreen(dispatch: Dispatch): HTMLElement {
  const body = el("div", { class: "pz-account-body" });
  void accountSession.confirmedUser().then((user) => {
    body.replaceChildren(...(user === undefined ? renderSignedOut(dispatch) : renderSignedIn(dispatch, user)));
  });
  return screenShell(headerSub({ title: "Account" }), [body]);
}
