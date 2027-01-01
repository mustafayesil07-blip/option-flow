#!/usr/bin/env bash
# OptionFlow regression suite.
#   cd tests && npm install && npx playwright install chromium && bash run.sh
# Serves the working tree on :8899 and the main branch (for old-vs-new
# golden comparisons) on :8898. CHROME=/path/to/chrome to use a local browser.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OLD="$(mktemp -d)"; mkdir -p "$OLD/option-flow"
git -C "$ROOT" show "${BASE:-origin/main}:index.html" > "$OLD/option-flow/index.html"
for f in manifest.json icon-192.png icon-512.png kurlar.json; do cp "$ROOT/$f" "$OLD/option-flow/" 2>/dev/null; done
(cd "$ROOT/.." && python3 -m http.server 8899 >/dev/null 2>&1) & P1=$!
(cd "$OLD" && python3 -m http.server 8898 >/dev/null 2>&1) & P2=$!
trap 'kill $P1 $P2 2>/dev/null; rm -rf "$OLD"' EXIT
sleep 1
FAIL=0
for t in ocr-commission butterfly-ocr butterfly-close butterfly-form tax-findings inapp calc-golden cohort-e2e modules-e2e responsive-e2e perf-e2e xr-golden xr-split owner theme-e2e; do
  echo "── $t"
  f="$(dirname "$0")/$t.js"; [ -f "$f" ] || f="$(dirname "$0")/$t-e2e.js"
  node "$f" 8899 2>&1 | tail -4; [ "${PIPESTATUS[0]}" -eq 0 ] || FAIL=1
done
exit $FAIL
