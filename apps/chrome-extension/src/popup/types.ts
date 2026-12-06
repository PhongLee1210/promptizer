import type { PopupState } from "./state-types";

export type PopupScreen = "main" | "suggestions" | "nano-setup" | "account";

export interface Dispatch {
  getState(): PopupState;
  getScreen(): PopupScreen;
  updateState(mutator: (state: PopupState) => PopupState): Promise<void>;
  announce(message: string): void;
  rerender(): void;
  goTo(screen: PopupScreen): void;
  refreshNano(): Promise<void>;
  startNanoDownload(): Promise<void>;
}
