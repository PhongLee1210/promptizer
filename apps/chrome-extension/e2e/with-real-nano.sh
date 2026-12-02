#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

rm -f src/entrypoints/e2e-fake-nano.content.ts
WXT_FEATURE_TRANSLATE_ON_PAGE=true pnpm build
PROMPTIZER_E2E_REAL_NANO=1 node e2e/real-nano/actions.mjs
