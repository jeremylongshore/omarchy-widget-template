#!/usr/bin/env bash
# Thin released-harness integration. No local vulnerability decision logic.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="${1:-$HERE}"
OUTPUT="${2:?usage: check-dependencies.sh TARGET OUTPUT_JSON}"
HARNESS="$HERE/node_modules/@intentsolutions/audit-harness"
# Refuse stale evidence even if setup or invocation fails.
mkdir -p "$(dirname "$OUTPUT")"
: > "$OUTPUT"
node -e 'if (require(process.argv[1]).version !== "2.0.0") process.exit(2)' "$HARNESS/package.json"
status=0
# HIGH is the published 2.0.0 default. No template-specific severity override.
node "$HARNESS/bin/audit-harness.js" scan --fail-closed "$TARGET" > "$OUTPUT" || status=$?
# An operationally empty/disabled gate must not look like successful evidence.
node - "$OUTPUT" <<'JS'
const fs = require("node:fs")
const rows = JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
const osv = Array.isArray(rows) ? rows.filter(row => row.gate_id === "audit-harness:ci:cve-osv") : []
if (osv.length !== 1 || !["PASS", "ADVISORY", "FAIL", "NOT_APPLICABLE"].includes(osv[0].result)) {
  throw new Error("Expected exactly one dependency gate evidence row")
}
JS
exit "$status"
