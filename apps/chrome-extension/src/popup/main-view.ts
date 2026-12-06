import type { NanoSetupStatus, PopupState } from "./state-types";

export type MainView =
  | { kind: "active" }
  | { kind: "paused" }
  | { kind: "nano-downloading"; percent: number }
  | { kind: "nano-setup"; status: NanoSetupStatus };

export function deriveMainView(state: PopupState): MainView {
  if (!state.globalEnabled) {
    return { kind: "paused" };
  }
  if (state.nano.status === "downloading") {
    return { kind: "nano-downloading", percent: state.nano.percent };
  }
  if (state.nano.status === "needs-download" || state.nano.status === "unsupported") {
    return { kind: "nano-setup", status: state.nano.status };
  }
  return { kind: "active" };
}

export function countEnabledPlatforms(state: PopupState): { enabled: number; total: number } {
  return {
    enabled: state.platforms.filter((platform) => platform.enabled).length,
    total: state.platforms.length,
  };
}
