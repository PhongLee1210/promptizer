import { defineConfig } from "wxt";

const EXTENSION_PUBLIC_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0tF0Z7Ks2S8aGduph+v7dRBBOw/wS9POWz7js/DpWanUDqferykmH33b4NxS0XylkBFvh4CzOnsQ5tJyJVg6y0uNk/YnQNHbvmNhY8xCDtYRFqctG/ovNqBNqp81LiNgp85ygiQ1X+PMvzvXlWawbsBVJPUdphJO+ECl+l5ZK19gITRjY3mARuWelyYIOXYz5bco/kITN+TC+q15PkJlxc1j9XMqnEkajgKkpwP1L3UIpcJF0PsbXyr3hRlLovhTRDutmddDe5fxbh3wB1LsPvo06sn24oXOpcPSGRjZbizG0EIrct/9Og+uZeamS4kcxjrI9lozz6yIP4usqspQeQIDAQAB";

export default defineConfig({
  srcDir: "src",
  manifest: {
    name: "Promptizer",
    key: EXTENSION_PUBLIC_KEY,
    description: "Preview a clearer version of the current prompt before replacing it.",
    minimum_chrome_version: "138",
    permissions: ["storage", "activeTab"],
    web_accessible_resources: [
      {
        resources: ["chip/mark.png"],
        matches: ["<all_urls>"],
      },
    ],
    commands: {
      "refine-prompt": {
        suggested_key: {
          default: "Ctrl+Shift+Y",
          mac: "Command+Shift+Y",
        },
        description: "Refine the active prompt",
      },
    },
  },
});
