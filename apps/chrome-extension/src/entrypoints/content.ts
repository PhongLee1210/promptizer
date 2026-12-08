import { startChipController } from "../content/controller";
import { isSiteEnabled } from "../content/site-control";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {
    if (!isSiteEnabled(window.location.href)) {
      return;
    }
    if (document.documentElement.hasAttribute("data-promptizer-active")) {
      return;
    }
    document.documentElement.setAttribute("data-promptizer-active", "");
    startChipController();
    if (import.meta.env.WXT_FEATURE_TRANSLATE_ON_PAGE === "true") {
      void import("../content/selection-translate").then((module) => module.startSelectionTranslate());
    }
  },
});
