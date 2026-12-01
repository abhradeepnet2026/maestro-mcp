#!/usr/bin/env bash
# Maestro MCP — stdio wire-protocol smoke test.
# Spawns the server, performs the MCP handshake, lists tools/resources/prompts,
# and executes real tool calls. Exits non-zero on any failure.
set -euo pipefail
cd "$(dirname "$0")"

MSG1='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"smoke","version":"1.0"}}}'
MSG2='{"jsonrpc":"2.0","method":"notifications/initialized"}'
MSG3='{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
MSG4='{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"orchestrate_task","arguments":{"task":"Users report the checkout page crashes on mobile Safari when applying a discount code; fix it and add regression tests"}}}'
MSG5='{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"select_capabilities","arguments":{"problem":"we need to understand this unfamiliar codebase before refactoring the auth module","phase":"understand"}}}'
MSG6='{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"run_quality_gate","arguments":{"claims":"VERIFIED :: full test suite ran green, output read, 0 failures\nUNVERIFIED :: security audit of the endpoint"}}}'
MSG7='{"jsonrpc":"2.0","id":6,"method":"resources/list"}'
MSG8='{"jsonrpc":"2.0","id":7,"method":"prompts/list"}'

OUT=$(printf '%s\n%s\n%s\n%s\n%s\n%s\n%s\n%s\n' "$MSG1" "$MSG2" "$MSG3" "$MSG4" "$MSG5" "$MSG6" "$MSG7" "$MSG8" | timeout 30 bun src/index.ts 2>/dev/null) || true

fail() { echo "SMOKE TEST FAILED: $1"; echo "--- output ---"; echo "$OUT" | head -c 3000; exit 1; }

echo "$OUT" | grep -q '"serverInfo"' || fail "initialize handshake missing"
echo "$OUT" | grep -q '"orchestrate_task"' || fail "tools/list missing orchestrate_task"
for t in get_next_action select_capabilities query_capability apply_superpowers_skill craft_loop record_finding issue_loop run_quality_gate evidence_report get_context suggest_acceptance_criteria; do
  echo "$OUT" | grep -q "\"$t\"" || fail "tools/list missing $t"
done
echo "$OUT" | grep -q 'Bug fix' || fail "orchestrate_task did not classify the bugfix intent"
echo "$OUT" | grep -q 'systematic-debugging' || fail "orchestrate_task missing systematic-debugging skill"
echo "$OUT" | grep -q 'Understand Anything' || fail "select_capabilities did not recommend Understand Anything"
echo "$OUT" | grep -q 'Graphify' || fail "select_capabilities did not recommend Graphify"
echo "$OUT" | grep -q 'UNKNOWN' || fail "quality gate did not render unknown verdicts"
echo "$OUT" | grep -q 'maestro://capabilities' || fail "resources/list missing capabilities resource"
echo "$OUT" | grep -q '"kickoff"' || fail "prompts/list missing kickoff prompt"
echo "$OUT" | grep -q '"isError":true' && fail "a tool call returned isError"
echo "$OUT" | grep -qi '"jsonrpc":"2.0","id":[0-9]*,"error' && fail "a JSON-RPC error response was returned"

echo "SMOKE TEST PASSED — initialize ✓  tools/list (12) ✓  orchestrate_task ✓  select_capabilities ✓  run_quality_gate ✓  resources ✓  prompts ✓"
